import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';

export interface UserSession {
  token: string;
  email: string;
  role: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly storageKey = 'titan_angular_auth';

  private readonly currentUser = signal<UserSession | null>(this.loadFromStorage());

  readonly user = this.currentUser.asReadonly();
  readonly token = computed(() => this.currentUser()?.token ?? null);
  readonly isLoggedIn = computed(() => !!this.currentUser());
  readonly isAdmin = computed(() => this.currentUser()?.role === 'Admin');

  login(email: string, password: string) {
    return this.http.post<Record<string, unknown>>('/api/auth/login', { email, password }).pipe(
      tap(res => this.saveFromResponse(res, email))
    );
  }

  register(email: string, password: string) {
    return this.http.post<Record<string, unknown>>('/api/auth/register', { email, password }).pipe(
      tap(res => this.saveFromResponse(res, email))
    );
  }

  logout(): void {
    localStorage.removeItem(this.storageKey);
    this.currentUser.set(null);
  }

  private saveFromResponse(res: Record<string, unknown>, fallbackEmail: string): void {
    const token = (res['token'] ?? res['accessToken'] ?? '') as string;
    const claims = this.decodeJwtPayload(token);

    const emailKey = Object.keys(claims).find(k => k === 'email' || k.endsWith('/emailaddress'));
    const roleKey = Object.keys(claims).find(k => k === 'role' || k === 'roles' || k.endsWith('/role'));

    const email =
      (res['email'] as string) ??
      (emailKey ? (claims[emailKey] as string) : undefined) ??
      fallbackEmail;

    const rawRole =
      res['role'] ??
      res['roles'] ??
      (roleKey ? claims[roleKey] : undefined) ??
      'User';

    const role = Array.isArray(rawRole)
      ? (rawRole.includes('Admin') ? 'Admin' : String(rawRole[0]))
      : String(rawRole);

    const session: UserSession = { token, email, role };
    localStorage.setItem(this.storageKey, JSON.stringify(session));
    this.currentUser.set(session);
  }

  private decodeJwtPayload(token: string): Record<string, unknown> {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(base64));
    } catch {
      return {};
    }
  }

  private loadFromStorage(): UserSession | null {
    const raw = localStorage.getItem(this.storageKey);
    return raw ? (JSON.parse(raw) as UserSession) : null;
  }
}
