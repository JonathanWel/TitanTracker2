using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using TitanTracker2.Server.Data;
using TitanTracker2.Server.Models;

namespace TitanTracker2.Server.Features.Workouts;

public class WorkoutService(AppDbContext db, IHttpContextAccessor httpContextAccessor) : IWorkoutService
{
    private string CurrentUserId =>
        httpContextAccessor.HttpContext?.User.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? throw new UnauthorizedAccessException("Gebruiker is niet ingelogd.");

    public async Task<List<WorkoutResponse>> GetAllAsync()
    {
        var userId = CurrentUserId;

        var workouts = await db.Workouts
            .AsNoTracking()
            .Where(w => w.UserId == userId)
            .Include(w => w.Exercises)
            .OrderByDescending(w => w.Date)
            .ToListAsync();

        return workouts.Select(w => new WorkoutResponse(
            w.Id,
            w.Date,
            w.Title,
            w.Notes,
            w.Exercises.Select(e => new ExerciseResponse(e.Id, e.Name, e.Sets, e.Reps, e.WeightKg)).ToList()
        )).ToList();
    }

    public async Task<(bool IsSuccess, string? Error, WorkoutResponse? Data)> CreateAsync(CreateWorkoutRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Title))
            return (false, "Titel is verplicht.", null);

        if (request.Exercises is null || request.Exercises.Count == 0 ||
            request.Exercises.Any(e => string.IsNullOrWhiteSpace(e.Name) || e.Sets <= 0 || e.Reps <= 0))
            return (false, "Voeg minstens één geldige oefening toe.", null);

        var workout = new Workout
        {
            UserId = CurrentUserId,
            Date = DateTime.UtcNow,
            Title = request.Title.Trim(),
            Notes = request.Notes?.Trim(),
            Exercises = request.Exercises.Select(e => new Exercise
            {
                Name = e.Name.Trim(),
                Sets = e.Sets,
                Reps = e.Reps,
                WeightKg = e.WeightKg
            }).ToList()
        };

        db.Workouts.Add(workout);
        await db.SaveChangesAsync();

        var response = new WorkoutResponse(
            workout.Id,
            workout.Date,
            workout.Title,
            workout.Notes,
            workout.Exercises.Select(e => new ExerciseResponse(e.Id, e.Name, e.Sets, e.Reps, e.WeightKg)).ToList()
        );

        return (true, null, response);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var userId = CurrentUserId;

        var workout = await db.Workouts
            .FirstOrDefaultAsync(w => w.Id == id && w.UserId == userId);

        if (workout is null) return false;

        db.Workouts.Remove(workout);
        await db.SaveChangesAsync();
        return true;
    }
}