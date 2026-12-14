using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using TitanTracker2.Server.Data;

namespace TitanTracker2.Server.Features.Admin;

public static class AdminEndpoints
{
    public static void MapAdminEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/admin")
            .WithTags("Admin")
            .RequireAuthorization(policy => policy.RequireRole("Admin"));

        group.MapGet("/users", async (UserManager<IdentityUser> userManager, AppDbContext db) =>
        {
            var users = await userManager.Users.AsNoTracking().ToListAsync();
            var workoutCounts = await db.Workouts
                .AsNoTracking()
                .GroupBy(w => w.UserId)
                .Select(g => new { UserId = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.UserId, x => x.Count);

            var metricCounts = await db.BodyMetrics
                .AsNoTracking()
                .GroupBy(m => m.UserId)
                .Select(g => new { UserId = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.UserId, x => x.Count);

            var result = new List<object>();
            foreach (var user in users)
            {
                var roles = await userManager.GetRolesAsync(user);
                result.Add(new
                {
                    user.Id,
                    user.Email,
                    Roles = roles,
                    WorkoutCount = workoutCounts.GetValueOrDefault(user.Id, 0),
                    BodyMetricCount = metricCounts.GetValueOrDefault(user.Id, 0)
                });
            }

            return Results.Ok(result);
        });
    }
}