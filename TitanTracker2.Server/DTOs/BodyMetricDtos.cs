namespace TitanTracker2.Server.DTOs;

public record CreateBodyMetricRequest(double WeightKg, double? BodyFatPercentage, string? Note);
public record BodyMetricResponse(int Id, DateTime Date, double WeightKg, double? BodyFatPercentage, string? Note);