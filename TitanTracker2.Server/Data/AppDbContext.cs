using Microsoft.EntityFrameworkCore;
using TitanTracker2.Server.Models;

namespace TitanTracker2.Server.Data
{
    public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
    {
        public DbSet<BodyMetric> BodyMetrics => Set<BodyMetric>();
        public DbSet<Workout> Workouts => Set<Workout>();
        public DbSet<Exercise> Exercises => Set<Exercise>();
    }
}