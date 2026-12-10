using TitanTracker2.Server.DTOs;
using TitanTracker2.Server.Services;

namespace TitanTracker2.Server.Endpoints
{
    public static class BodyMetricEndpoints
    {
        public static void MapBodyMetricEndpoints(this WebApplication app)
        {
            var group = app.MapGroup("/api/body-metrics")
                .WithTags("BodyMetrics")
                .RequireAuthorization();
            group.MapGet("/", async (IBodyMetricService service) =>
            {
                var bodyMetrics = await service.GetAllAsync();
                return Results.Ok(bodyMetrics);
            });
            group.MapGet("/{id:int}", async (int id, IBodyMetricService service) =>
            {
                var bodyMetric = await service.GetByIdAsync(id);
                return bodyMetric is not null ? Results.Ok(bodyMetric) : Results.NotFound();
            });
            group.MapPost("/", async (CreateBodyMetricRequest request, IBodyMetricService service) =>
            {
                var result = await service.CreateAsync(request);
                return result.IsSuccess
                    ? Results.Created($"/api/body-metrics/{result.Data!.Id}", result.Data)
                    : Results.BadRequest(result.Error);
            });
            group.MapDelete("/{id:int}", async (int id, IBodyMetricService service) =>
              {
                  var deleted = await service.DeleteAsync(id);
                  return deleted ? Results.NoContent() : Results.NotFound();
              });
        }
    }
}
