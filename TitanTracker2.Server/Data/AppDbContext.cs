using Microsoft.EntityFrameworkCore;
using TitanTracker2.Server.Models;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;

namespace TitanTracker2.Server.Data
{
    public class AppDbContext(DbContextOptions<AppDbContext> options) : IdentityDbContext(options)
    {
        public DbSet<BodyMetric> BodyMetrics => Set<BodyMetric>();
        public DbSet<Workout> Workouts => Set<Workout>();
        public DbSet<Exercise> Exercises => Set<Exercise>();
    }
}