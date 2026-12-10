using TitanTracker2.Server.DTOs;
using TitanTracker2.Server.Services;    

namespace TitanTracker2.Server.Endpoints
{
    public static class WorkoutEndpoint
    {
        public static void MapWorkoutEndpoints(this WebApplication app)
        {
            var group = app.MapGroup("/api/workouts")
                .WithTags("Workouts")
                .RequireAuthorization();
            group.MapGet("/", async (IWorkoutService service) =>
            {
                var workouts = await service.GetAllAsync();
                return Results.Ok(workouts);
            });
            group.MapPost("/", async (CreateWorkoutRequest request, IWorkoutService service) =>
            {
                var result = await service.CreateAsync(request);
                return result.IsSuccess
                    ? Results.Created($"/api/workouts/{result.Data!.Id}", result.Data)
                    : Results.BadRequest(result.Error);
            });
            group.MapDelete("/{id:int}", async (int id, IWorkoutService service) =>
            {
                var deleted = await service.DeleteAsync(id);
                return deleted ? Results.NoContent() : Results.NotFound();
            });
        }
    }   
}
