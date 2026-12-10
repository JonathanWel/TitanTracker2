namespace TitanTracker2.Server.Models;

public class BodyMetric
{
    public int Id { get; set; }
    public DateTime Date { get; set; } = DateTime.UtcNow;
    public double WeightKg { get; set; }
    public double? BodyFatPercentage { get; set; }
    public string? Note { get; set; }
    public string UserId { get; set; } = string.Empty;
}