namespace TitanTracker2.Server.Features.Workouts;

public record CreateExerciseRequest(string Name, int Sets, int Reps, double WeightKg);
public record CreateWorkoutRequest(string Title, string? Notes, List<CreateExerciseRequest> Exercises);

public record ExerciseResponse(int Id, string Name, int Sets, int Reps, double WeightKg);
public record WorkoutResponse(int Id, DateTime Date, string Title, string? Notes, List<ExerciseResponse> Exercises);