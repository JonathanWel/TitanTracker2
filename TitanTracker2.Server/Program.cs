using Microsoft.EntityFrameworkCore;
using TitanTracker2.Server.Data;
using TitanTracker2.Server.Endpoints;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

builder.Services.AddControllers();
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();
builder.Services.AddDbContext<TitanTracker2.Server.Data.AppDbContext>(options =>
    options.UseSqlite("Data Source=titantracker2.db"));
builder.Services.AddScoped<TitanTracker2.Server.Services.IWorkoutService, TitanTracker2.Server.Services.WorkoutService>();
builder.Services.AddScoped<TitanTracker2.Server.Services.IBodyMetricService, TitanTracker2.Server.Services.BodyMetricService>();

var app = builder.Build();

app.UseDefaultFiles();
app.MapStaticAssets();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

app.UseAuthorization();

app.MapControllers();

app.MapFallbackToFile("/index.html");

app.MapBodyMetricEndpoints();

app.MapWorkoutEndpoints();

app.Run();
