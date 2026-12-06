using TitanTracker2.Server.DTOs;

namespace TitanTracker2.Server.Services;

public interface IWorkoutService
{
    Task<List<WorkoutResponse>> GetAllAsync();
    Task<(bool IsSuccess, string? Error, WorkoutResponse? Data)> CreateAsync(CreateWorkoutRequest request);
    Task<bool> DeleteAsync(int id);
}