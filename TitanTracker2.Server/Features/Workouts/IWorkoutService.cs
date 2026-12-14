namespace TitanTracker2.Server.Features.Workouts;

public interface IWorkoutService
{
    Task<List<WorkoutResponse>> GetAllAsync();
    Task<(bool IsSuccess, string? Error, WorkoutResponse? Data)> CreateAsync(CreateWorkoutRequest request);
    Task<bool> DeleteAsync(int id);
}