const TOKEN_KEY = "titantracker_jwt";
const EMAIL_KEY = "titantracker_email";

export function saveAuth(token, email) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(EMAIL_KEY, email);
}

export function getToken() {
    return localStorage.getItem(TOKEN_KEY);
}

export function getUserEmail() {
    return localStorage.getItem(EMAIL_KEY);
}

export function clearAuth() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(EMAIL_KEY);
}

export async function apiRequest(url, options = {}) {
    const token = getToken();

    const headers = {
        "Content-Type": "application/json",
        ...options.headers
    };

    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(url, {
        ...options,
        headers
    });

    // Als het JWT-token verlopen of ongeldig is (401), loggen we automatisch uit
    if (response.status === 401 && !url.includes("/api/auth/login")) {
        clearAuth();
        window.dispatchEvent(new Event("auth:expired"));
        throw new Error("Je sessie is verlopen. Log opnieuw in.");
    }

    // Bij 204 No Content (zoals bij DELETE) is er geen JSON-body
    if (response.status === 204) {
        return null;
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) {
        // ASP.NET Identity geeft soms een array van foutmeldingen terug bij registratie
        if (Array.isArray(data)) {
            throw new Error(data.join(" "));
        }
        throw new Error(data?.message || data?.error || `Fout (${response.status})`);
    }

    return data;
}