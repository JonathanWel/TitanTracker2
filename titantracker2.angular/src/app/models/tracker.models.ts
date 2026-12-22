export interface AuthResponse {
  token: string;
  email: string;
  role: string;
  expiresInSeconds?: number;
}

export interface BodyMetric {
  id: number;
  date: string;
  weightKg: number;
  bodyFatPercentage: number | null;
  note: string | null;
}

export interface Exercise {
  id?: number;
  name: string;
  sets: number;
  reps: number;
  weightKg: number;
}

export interface Workout {
  id: number;
  date: string;
  title: string;
  notes: string | null;
  exercises: Exercise[];
}

export interface AdminUserSummary {
  id: string;
  email: string;
  roles: string[];
  workoutCount: number;
  bodyMetricCount: number;
}
