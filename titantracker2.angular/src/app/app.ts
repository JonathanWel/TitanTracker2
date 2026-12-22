import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from './services/auth.service';
import { TrackerService } from './services/tracker.service';
import { AdminUserSummary, BodyMetric, Exercise, Workout } from './models/tracker.models';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  readonly auth = inject(AuthService);
  private readonly tracker = inject(TrackerService);

  // Auth formulier state
  isRegisterMode = false;
  email = '';
  password = '';
  errorMessage = signal<string | null>(null);
  isLoading = signal(false);

  // Data state (Angular Signals)
  metrics = signal<BodyMetric[]>([]);
  workouts = signal<Workout[]>([]);
  adminUsers = signal<AdminUserSummary[]>([]);

  // Nieuw BodyMetric formulier
  metricDate = new Date().toISOString().split('T')[0];
  weightKg: number | null = null;
  bodyFatPercentage: number | null = null;
  metricNote = '';

  // Nieuw Workout formulier
  workoutDate = new Date().toISOString().split('T')[0];
  workoutTitle = '';
  workoutNotes = '';
  exercises: Exercise[] = [{ name: '', sets: 3, reps: 10, weightKg: 0 }];

  ngOnInit(): void {
    if (this.auth.isLoggedIn()) {
      this.loadDashboardData();
    }
  }

  submitAuth(): void {
    this.errorMessage.set(null);
    this.isLoading.set(true);

    const request$ = this.isRegisterMode
      ? this.auth.register(this.email, this.password)
      : this.auth.login(this.email, this.password);

    request$.subscribe({
      next: () => {
        this.isLoading.set(false);
        this.password = '';
        this.loadDashboardData();
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err?.error?.message ?? 'Inloggen of registreren mislukt.');
      }
    });
  }

  logout(): void {
    this.auth.logout();
    this.metrics.set([]);
    this.workouts.set([]);
    this.adminUsers.set([]);
  }

  loadDashboardData(): void {
    this.tracker.getBodyMetrics().subscribe({
      next: (data) => this.metrics.set(data),
      error: () => this.errorMessage.set('Kon lichaamsmetingen niet laden.')
    });

    this.tracker.getWorkouts().subscribe({
      next: (data) => this.workouts.set(data),
      error: () => this.errorMessage.set('Kon workouts niet laden.')
    });

    if (this.auth.isAdmin()) {
      this.tracker.getAdminUsers().subscribe({
        next: (users) => this.adminUsers.set(users)
      });
    }
  }

  addMetric(): void {
    if (!this.weightKg) return;
    this.tracker.addBodyMetric({
      date: this.metricDate,
      weightKg: this.weightKg,
      bodyFatPercentage: this.bodyFatPercentage ?? null,
      note: this.metricNote.trim() || null
    }).subscribe({
      next: (created) => {
        this.metrics.update(list => [created, ...list]);
        this.weightKg = null;
        this.bodyFatPercentage = null;
        this.metricNote = '';
      }
    });
  }

  deleteMetric(id: number): void {
    this.tracker.deleteBodyMetric(id).subscribe({
      next: () => this.metrics.update(list => list.filter(m => m.id !== id))
    });
  }

  addExerciseRow(): void {
    this.exercises.push({ name: '', sets: 3, reps: 10, weightKg: 0 });
  }

  removeExerciseRow(index: number): void {
    if (this.exercises.length > 1) {
      this.exercises.splice(index, 1);
    }
  }

  addWorkout(): void {
    if (!this.workoutTitle.trim()) return;
    const validExercises = this.exercises.filter(e => e.name.trim() !== '');

    this.tracker.addWorkout({
      date: this.workoutDate,
      title: this.workoutTitle.trim(),
      notes: this.workoutNotes.trim() || null,
      exercises: validExercises
    }).subscribe({
      next: (created) => {
        this.workouts.update(list => [created, ...list]);
        this.workoutTitle = '';
        this.workoutNotes = '';
        this.exercises = [{ name: '', sets: 3, reps: 10, weightKg: 0 }];
      }
    });
  }

  deleteWorkout(id: number): void {
    this.tracker.deleteWorkout(id).subscribe({
      next: () => this.workouts.update(list => list.filter(w => w.id !== id))
    });
  }
}
