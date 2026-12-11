using Microsoft.EntityFrameworkCore;
using TitanTracker2.Server.Data;
using TitanTracker2.Server.DTOs;
using TitanTracker2.Server.Services;
using System.Security.Claims;
using Microsoft.AspNetCore.Http;

namespace TitanTracker.Tests;

public class ServiceTests
{
    private static IHttpContextAccessor CreateFakeUser(string userId = "test-user-1")
    {
        var claims = new[] { new Claim(ClaimTypes.NameIdentifier, userId) };
        var identity = new ClaimsIdentity(claims, "TestAuth");
        var principal = new ClaimsPrincipal(identity);
        return new FakeHttpContextAccessor(principal);
    }

    [Fact]
    public async Task BodyMetric_CreateAndGetAll_ReturnsSavedMetric()
    {   // Arrange
        var options = new DbContextOptionsBuilder<TitanTracker2.Server.Data.AppDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;
        using var context = new TitanTracker2.Server.Data.AppDbContext(options);
        var service = new BodyMetricService(context, CreateFakeUser());
        var createRequest = new TitanTracker2.Server.DTOs.CreateBodyMetricRequest(84.5, 16.2, "Morning measurement");
        // Act
        var createResult = await service.CreateAsync(createRequest);
        var getAllResult = await service.GetAllAsync();
        // Assert
        Assert.True(createResult.IsSuccess);
        Assert.NotNull(getAllResult);
        Assert.Single(getAllResult);
        var metric = getAllResult.First();
        Assert.Equal(84.5, metric.WeightKg);
        Assert.Equal(16.2, metric.BodyFatPercentage);
        Assert.Equal("Morning measurement", metric.Note);
    }

    [Fact] 
    public async Task BodyMetric_InvalidWeight_ReturnsError()
     {
          // Arrange
          var options = new DbContextOptionsBuilder<TitanTracker2.Server.Data.AppDbContext>()
                .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
                .Options;
          using var context = new TitanTracker2.Server.Data.AppDbContext(options);
          var service = new BodyMetricService(context, CreateFakeUser());
          var createRequest = new TitanTracker2.Server.DTOs.CreateBodyMetricRequest(-5, 20, "Invalid weight");
          // Act
          var createResult = await service.CreateAsync(createRequest);
          // Assert
          Assert.False(createResult.IsSuccess);
          Assert.Equal("Gewicht moet groter zijn dan 0 kg.", createResult.Error);
    }

    [Fact]
    public async Task Workout_CreateWithExercises_IncludesExercises()
    {
        // Arrange
        var options = new DbContextOptionsBuilder<TitanTracker2.Server.Data.AppDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;
        using var context = new TitanTracker2.Server.Data.AppDbContext(options);
        var service = new WorkoutService(context, CreateFakeUser());
        var createRequest = new TitanTracker2.Server.DTOs.CreateWorkoutRequest(
            "Leg Day",
            "Felt strong today.",
            new List<TitanTracker2.Server.DTOs.CreateExerciseRequest>
            {
                new TitanTracker2.Server.DTOs.CreateExerciseRequest("Squats", 4, 10, 80),
                new TitanTracker2.Server.DTOs.CreateExerciseRequest("Lunges", 3, 12, 40)
            });
        // Act
        var createResult = await service.CreateAsync(createRequest);
        var getAllResult = await service.GetAllAsync();
        // Assert
        Assert.True(createResult.IsSuccess);
        Assert.NotNull(getAllResult);
        Assert.Single(getAllResult);
        var workout = getAllResult.First();
        Assert.Equal("Leg Day", workout.Title);
        Assert.Equal("Felt strong today.", workout.Notes);
        Assert.Equal(2, workout.Exercises.Count);
        var squats = workout.Exercises.FirstOrDefault(e => e.Name == "Squats");
        Assert.NotNull(squats);
        Assert.Equal(4, squats!.Sets);
        Assert.Equal(10, squats.Reps);
        Assert.Equal(80, squats.WeightKg);
        var lunges = workout.Exercises.FirstOrDefault(e => e.Name == "Lunges");
        Assert.NotNull(lunges);
        Assert.Equal(3, lunges!.Sets);
        Assert.Equal(12, lunges.Reps);
        Assert.Equal(40, lunges.WeightKg);
    }

    [Fact]
    public async Task Workout_DeleteExisting_RemovesWorkout()
    {
        // Arrange
        var options = new DbContextOptionsBuilder<TitanTracker2.Server.Data.AppDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;
        using var context = new TitanTracker2.Server.Data.AppDbContext(options);
        var service = new WorkoutService(context, CreateFakeUser());
        var createRequest = new TitanTracker2.Server.DTOs.CreateWorkoutRequest(
            "Leg Day",
            "Felt strong today.",
            new List<TitanTracker2.Server.DTOs.CreateExerciseRequest>
            {
                new TitanTracker2.Server.DTOs.CreateExerciseRequest("Squats", 4, 10, 80),
                new TitanTracker2.Server.DTOs.CreateExerciseRequest("Lunges", 3, 12, 40)
            });
        var createResult = await service.CreateAsync(createRequest);
        Assert.True(createResult.IsSuccess);
        var workoutId = createResult.Data!.Id;
        // Act
        var deleteResult = await service.DeleteAsync(workoutId);
        var getAllResult = await service.GetAllAsync();
        // Assert
        Assert.True(deleteResult);
        Assert.Empty(getAllResult);
    }

    [Fact]
    public async Task GetByIdAsync_ExistingId_ReturnsBodyMetric()
    {
        // Arrange
        var options = new DbContextOptionsBuilder<TitanTracker2.Server.Data.AppDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;
        using var context = new TitanTracker2.Server.Data.AppDbContext(options);
        var service = new BodyMetricService(context, CreateFakeUser());
        var createRequest = new TitanTracker2.Server.DTOs.CreateBodyMetricRequest(82.5, 14.2, "Test meting");
        var createResult = await service.CreateAsync(createRequest);
        Assert.True(createResult.IsSuccess);
        var createdMetricId = createResult.Data!.Id;
        // Act
        var retrievedMetric = await service.GetByIdAsync(createdMetricId);
        // Assert
        Assert.NotNull(retrievedMetric);
        Assert.Equal(createdMetricId, retrievedMetric!.Id);
        Assert.Equal(82.5, retrievedMetric.WeightKg);
        Assert.Equal(14.2, retrievedMetric.BodyFatPercentage);
        Assert.Equal("Test meting", retrievedMetric.Note);
    }

    [Fact]
    public void RoleClaim_AdminVsUser_EnforcesCorrectRoleIdentity()
    {
        // Arrange
        var adminClaims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, "admin-1"),
            new Claim(ClaimTypes.Role, "Admin")
        };
        var userClaims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, "user-1"),
            new Claim(ClaimTypes.Role, "User")
        };

        var adminPrincipal = new ClaimsPrincipal(new ClaimsIdentity(adminClaims, "TestAuth"));
        var userPrincipal = new ClaimsPrincipal(new ClaimsIdentity(userClaims, "TestAuth"));

        // Assert
        Assert.True(adminPrincipal.IsInRole("Admin"));
        Assert.False(adminPrincipal.IsInRole("User"));
        Assert.True(userPrincipal.IsInRole("User"));
        Assert.False(userPrincipal.IsInRole("Admin"));
    }

    [Fact]
    public async Task DataIsolation_MultipleUsers_SeparatesMetricsAndWorkouts()
    {
        // Arrange
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;
        using var context = new AppDbContext(options);

        var serviceUserA = new BodyMetricService(context, CreateFakeUser("user-A"));
        var serviceUserB = new BodyMetricService(context, CreateFakeUser("user-B"));

        // Act
        await serviceUserA.CreateAsync(new CreateBodyMetricRequest(80.0, 15.0, "User A meting"));
        await serviceUserB.CreateAsync(new CreateBodyMetricRequest(65.0, 21.0, "User B meting"));

        var metricsUserA = await serviceUserA.GetAllAsync();
        var metricsUserB = await serviceUserB.GetAllAsync();

        // Assert
        Assert.Single(metricsUserA);
        Assert.Equal(80.0, metricsUserA.First().WeightKg);

        Assert.Single(metricsUserB);
        Assert.Equal(65.0, metricsUserB.First().WeightKg);
    }

    private sealed class  FakeHttpContextAccessor(ClaimsPrincipal user) : IHttpContextAccessor
    {
        public HttpContext? HttpContext { get; set; } = new DefaultHttpContext { User = user };
    }
}
