const TOKEN_KEY = "titan_jwt_token";
const EMAIL_KEY = "titan_user_email";

export function saveAuth(token: string, email: string): void {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(EMAIL_KEY, email);
}

export function getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
}

export function getUserEmail(): string | null {
    return localStorage.getItem(EMAIL_KEY);
}

export function clearAuth(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(EMAIL_KEY);
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
    try {
        const base64Url = token.split(".")[1];
        const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
        return JSON.parse(atob(base64));
    } catch {
        return null;
    }
}

export function getUserRoles(): string[] {
    const token = getToken();
    if (!token) return [];
    const payload = decodeJwtPayload(token);
    if (!payload) return [];

    const roleKey = Object.keys(payload).find(
        (key) => key === "role" || key.endsWith("/claims/role")
    );
    const roleClaim = roleKey ? payload[roleKey] : null;
    if (!roleClaim) return [];
    return Array.isArray(roleClaim) ? (roleClaim as string[]) : [roleClaim as string];
}

export async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
    const token = getToken();
    const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(options.headers as Record<string, string>),
    };

    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(url, { ...options, headers });

    if (response.status === 401) {
        clearAuth();
        window.dispatchEvent(new Event("auth:expired"));
        throw new Error("Je sessie is verlopen. Log opnieuw in.");
    }

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || `Fout (${response.status})`);
    }

    if (response.status === 204) {
        return null as T;
    }

    return (await response.json()) as T;
}