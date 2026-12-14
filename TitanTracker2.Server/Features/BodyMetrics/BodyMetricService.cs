using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using TitanTracker2.Server.Data;
using TitanTracker2.Server.Models;

namespace TitanTracker2.Server.Features.BodyMetrics;

public class BodyMetricService(AppDbContext db, IHttpContextAccessor httpContextAccessor) : IBodyMetricService
{
    private string CurrentUserId =>
        httpContextAccessor.HttpContext?.User.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? throw new UnauthorizedAccessException("Gebruiker is niet ingelogd.");

    public async Task<List<BodyMetricResponse>> GetAllAsync()
    {
        var userId = CurrentUserId;

        var items = await db.BodyMetrics
            .AsNoTracking()
            .Where(m => m.UserId == userId)
            .OrderByDescending(m => m.Date)
            .ToListAsync();

        return items
            .Select(m => new BodyMetricResponse(m.Id, m.Date, m.WeightKg, m.BodyFatPercentage, m.Note))
            .ToList();
    }

    public async Task<BodyMetricResponse?> GetByIdAsync(int id)
    {
        var userId = CurrentUserId;

        var metric = await db.BodyMetrics.AsNoTracking()
            .FirstOrDefaultAsync(m => m.Id == id && m.UserId == userId);

        if (metric is null) return null;
        return new BodyMetricResponse(metric.Id, metric.Date, metric.WeightKg, metric.BodyFatPercentage, metric.Note);
    }

    public async Task<(bool IsSuccess, string? Error, BodyMetricResponse? Data)> CreateAsync(CreateBodyMetricRequest request)
    {
        if (request.WeightKg <= 0)
            return (false, "Gewicht moet groter zijn dan 0 kg.", null);

        var metric = new BodyMetric
        {
            UserId = CurrentUserId,
            Date = DateTime.UtcNow,
            WeightKg = request.WeightKg,
            BodyFatPercentage = request.BodyFatPercentage,
            Note = request.Note?.Trim()
        };

        db.BodyMetrics.Add(metric);
        await db.SaveChangesAsync();

        var response = new BodyMetricResponse(metric.Id, metric.Date, metric.WeightKg, metric.BodyFatPercentage, metric.Note);
        return (true, null, response);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var userId = CurrentUserId;

        var metric = await db.BodyMetrics
            .FirstOrDefaultAsync(m => m.Id == id && m.UserId == userId);

        if (metric is null) return false;

        db.BodyMetrics.Remove(metric);
        await db.SaveChangesAsync();
        return true;
    }
}