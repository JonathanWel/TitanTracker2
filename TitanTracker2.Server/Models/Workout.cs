namespace TitanTracker2.Server.Models;

public class Workout
{
    public int Id { get; set; }
    public DateTime Date { get; set; } = DateTime.UtcNow;
    public string Title { get; set; } = string.Empty;
    public string? Notes { get; set; }
    public List<Exercise>? Exercises { get; set; } = [];
    public string UserId { get; set; } = string.Empty;
}
