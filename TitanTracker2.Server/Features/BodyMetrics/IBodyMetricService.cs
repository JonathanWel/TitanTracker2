namespace TitanTracker2.Server.Features.BodyMetrics;

public interface IBodyMetricService
{
    Task<List<BodyMetricResponse>> GetAllAsync();
    Task<BodyMetricResponse?> GetByIdAsync(int id);
    Task<(bool IsSuccess, string? Error, BodyMetricResponse? Data)> CreateAsync(CreateBodyMetricRequest request);
    Task<bool> DeleteAsync(int id);
}
