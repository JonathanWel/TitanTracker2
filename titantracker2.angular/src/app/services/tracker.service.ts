import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AdminUserSummary, BodyMetric, Workout } from '../models/tracker.models';

@Injectable({ providedIn: 'root' })
export class TrackerService {
  private readonly http = inject(HttpClient);

  getBodyMetrics() {
    return this.http.get<BodyMetric[]>('/api/body-metrics');
  }

  addBodyMetric(metric: Omit<BodyMetric, 'id'>) {
    return this.http.post<BodyMetric>('/api/body-metrics', metric);
  }

  deleteBodyMetric(id: number) {
    return this.http.delete<void>(`/api/body-metrics/${id}`);
  }

  getWorkouts() {
    return this.http.get<Workout[]>('/api/workouts');
  }

  addWorkout(workout: Omit<Workout, 'id'>) {
    return this.http.post<Workout>('/api/workouts', workout);
  }

  deleteWorkout(id: number) {
    return this.http.delete<void>(`/api/workouts/${id}`);
  }

  getAdminUsers() {
    return this.http.get<AdminUserSummary[]>('/api/admin/users');
  }
}
