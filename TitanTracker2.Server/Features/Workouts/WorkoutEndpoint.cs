using System.Text;

namespace TitanTracker2.Server.Features.Workouts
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
            group.MapGet("/export", async (IWorkoutService service) =>
            {
                var workouts = await service.GetAllAsync();

                var sb = new StringBuilder();
                sb.AppendLine("Datum;Workout;Notities;Oefening;Sets;Reps;Gewicht_Kg");

                foreach (var w in workouts)
                {
                    var dateStr = w.Date.ToString("yyyy-MM-dd");
                    var safeTitle = w.Title.Replace(";", ",");
                    var safeNotes = (w.Notes ?? "").Replace(";", ",");

                    foreach (var ex in w.Exercises)
                    {
                        var safeEx = ex.Name.Replace(";", ",");
                        sb.AppendLine($"{dateStr};{safeTitle};{safeNotes};{safeEx};{ex.Sets};{ex.Reps};{ex.WeightKg}");
                    }
                }

                // UTF-8 BOM zodat Excel accenten en tekens direct goed toont
                var preamble = Encoding.UTF8.GetPreamble();
                var bodyBytes = Encoding.UTF8.GetBytes(sb.ToString());
                var fileBytes = preamble.Concat(bodyBytes).ToArray();

                return Results.File(fileBytes, "text/csv; charset=utf-8", "titantracker-workouts.csv");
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
