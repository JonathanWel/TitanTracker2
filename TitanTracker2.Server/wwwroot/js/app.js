import { saveAuth, getToken, getUserEmail, getUserRoles, getSessionExpiration, clearAuth, apiRequest } from "./api.js";

let isRegisterMode = false;

// DOM-elementen ophalen
const alertBox = document.getElementById("alert-box");
const authSection = document.getElementById("auth-section");
const dashboardSection = document.getElementById("dashboard-section");
const userNav = document.getElementById("user-nav");
const userEmailDisplay = document.getElementById("user-email-display");
const userRoleBadge = document.getElementById("user-role-badge");
const sessionTimer = document.getElementById("session-timer");
const adminSection = document.getElementById("admin-section");
const adminUsersList = document.getElementById("admin-users-list");
const tabLogin = document.getElementById("tab-login");
const tabRegister = document.getElementById("tab-register");
const authForm = document.getElementById("auth-form");
const authSubmitBtn = document.getElementById("auth-submit-btn");
const logoutBtn = document.getElementById("logout-btn");
let sessionInterval = null;

const metricForm = document.getElementById("metric-form");
const metricsList = document.getElementById("metrics-list");

const workoutForm = document.getElementById("workout-form");
const exercisesContainer = document.getElementById("exercises-container");
const addExerciseBtn = document.getElementById("add-exercise-btn");
const workoutsList = document.getElementById("workouts-list");
const exportWorkoutsBtn = document.getElementById("export-workouts-btn");
const metricsChartContainer = document.getElementById("metrics-chart-container");
let metricsChartInstance = null;

// Hulpfunctie voor meldingen bovenaan
function showAlert(message, type = "error") {
    alertBox.textContent = message;
    alertBox.className = `alert ${type}`;
    setTimeout(() => alertBox.classList.add("hidden"), 5000);
}

// Wissel tussen Login- en Registratietabblad
tabLogin.addEventListener("click", () => {
    isRegisterMode = false;
    tabLogin.classList.add("active");
    tabRegister.classList.remove("active");
    authSubmitBtn.textContent = "Inloggen";
});

tabRegister.addEventListener("click", () => {
    isRegisterMode = true;
    tabRegister.classList.add("active");
    tabLogin.classList.remove("active");
    authSubmitBtn.textContent = "Account aanmaken";
});

// Formulier voor Inloggen / Registreren
authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    try {
        if (isRegisterMode) {
            await apiRequest("/api/auth/register", {
                method: "POST",
                body: JSON.stringify({ email, password })
            });
            showAlert("Account aangemaakt! Je kunt nu inloggen.", "success");
            tabLogin.click();
        } else {
            const response = await apiRequest("/api/auth/login", {
                method: "POST",
                body: JSON.stringify({ email, password })
            });
            saveAuth(response.token, email);
            authForm.reset();
            updateUI();
        }
    } catch (err) {
        showAlert(err.message, "error");
    }
});

// Uitloggen (handmatig of wanneer token verlopen is)
function logout(message = null) {
    clearAuth();
    updateUI();
    if (message) showAlert(message, "error");
}

logoutBtn.addEventListener("click", () => logout());
window.addEventListener("auth:expired", () => logout("Je sessie is verlopen. Log opnieuw in."));

// ================= BODY METRICS =================
function renderMetricsChart(metrics) {
    if (typeof Chart === "undefined") return; // Chart.js is nog niet geladen
    if (!metrics || metrics.length === 0) {
        metricsChartContainer.classList.add("hidden");
        if (metricsChartInstance) {
            metricsChartInstance.destroy();
            metricsChartInstance = null;
        }
        return;
    }

    metricsChartContainer.classList.remove("hidden");

    // Chronologisch sorteren (oud -> nieuw) voor een logische tijdlijn van links naar rechts
    const sorted = [...metrics].sort((a, b) => new Date(a.date) - new Date(b.date));
    const labels = sorted.map((m) => new Date(m.date).toLocaleDateString("nl-BE"));
    const weights = sorted.map((m) => m.weightKg);
    const bodyFats = sorted.map((m) => m.bodyFatPercentage);

    if (metricsChartInstance) {
        metricsChartInstance.destroy();
    }

    const ctx = document.getElementById("metrics-chart").getContext("2d");
    metricsChartInstance = new Chart(ctx, {
        type: "line",
        data: {
            labels,
            datasets: [
                {
                    label: "Gewicht (kg)",
                    data: weights,
                    borderColor: "#2563eb",
                    backgroundColor: "rgba(37, 99, 235, 0.15)",
                    tension: 0.3,
                    fill: true,
                    yAxisID: "y"
                },
                {
                    label: "Vet %",
                    data: bodyFats,
                    borderColor: "#f59e0b",
                    backgroundColor: "rgba(245, 158, 11, 0.15)",
                    tension: 0.3,
                    spanGaps: true,
                    yAxisID: "y1"
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    type: "linear",
                    position: "left",
                    grace: "15%",
                    title: { display: true, text: "Kg" }
                },
                y1: {
                    type: "linear",
                    position: "right",
                    grace: "15%",
                    grid: { drawOnChartArea: false },
                    title: { display: true, text: "Vet %" }
                }
            }
        }
    });
}

async function loadMetrics() {
    try {
        const metrics = await apiRequest("/api/body-metrics");
        renderMetricsChart(metrics);
        metricsList.innerHTML = "";

        if (metrics.length === 0) {
            metricsList.innerHTML = `<li class="muted">Nog geen metingen geregistreerd.</li>`;
            return;
        }

        metrics.forEach((m) => {
            const li = document.createElement("li");
            const dateStr = new Date(m.date).toLocaleDateString("nl-BE");
            const fatStr = m.bodyFatPercentage ? ` &bull; ${m.bodyFatPercentage}% vet` : "";
            const noteStr = m.note ? `<br><small class="muted">${m.note}</small>` : "";

            li.innerHTML = `
                <div>
                    <strong>${m.weightKg} kg</strong>${fatStr} <small class="muted">(${dateStr})</small>
                    ${noteStr}
                </div>
                <button class="btn btn-danger">Verwijder</button>
            `;

            li.querySelector("button").addEventListener("click", () => deleteMetric(m.id));
            metricsList.appendChild(li);
        });
    } catch (err) {
        showAlert(err.message, "error");
    }
}

metricForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const weightKg = parseFloat(document.getElementById("metric-weight").value);
    const fatInput = document.getElementById("metric-fat").value;
    const bodyFatPercentage = fatInput ? parseFloat(fatInput) : null;
    const note = document.getElementById("metric-note").value.trim() || null;

    try {
        await apiRequest("/api/body-metrics", {
            method: "POST",
            body: JSON.stringify({ weightKg, bodyFatPercentage, note })
        });
        metricForm.reset();
        showAlert("Meting opgeslagen!", "success");
        await loadMetrics();
    } catch (err) {
        showAlert(err.message, "error");
    }
});

async function deleteMetric(id) {
    try {
        await apiRequest(`/api/body-metrics/${id}`, { method: "DELETE" });
        await loadMetrics();
    } catch (err) {
        showAlert(err.message, "error");
    }
}

// ================= WORKOUTS =================
function addExerciseRow() {
    const row = document.createElement("div");
    row.className = "exercise-row";
    row.innerHTML = `
        <input type="text" class="ex-name" placeholder="Oefening (bv. Bench Press)" required>
        <input type="number" class="ex-sets" placeholder="Sets" min="1" required>
        <input type="number" class="ex-reps" placeholder="Reps" min="1" required>
        <input type="number" step="0.5" class="ex-weight" placeholder="Kg" min="0" required>
        <button type="button" class="btn btn-danger remove-ex-btn">X</button>
    `;

    row.querySelector(".remove-ex-btn").addEventListener("click", () => {
        if (exercisesContainer.children.length > 1) {
            row.remove();
        } else {
            showAlert("Een workout heeft minstens 1 oefening nodig.", "error");
        }
    });

    exercisesContainer.appendChild(row);
}

addExerciseBtn.addEventListener("click", addExerciseRow);

async function loadWorkouts() {
    try {
        const workouts = await apiRequest("/api/workouts");
        workoutsList.innerHTML = "";

        if (workouts.length === 0) {
            workoutsList.innerHTML = `<li class="muted">Nog geen workouts geregistreerd.</li>`;
            return;
        }

        workouts.forEach((w) => {
            const li = document.createElement("li");
            const dateStr = new Date(w.date).toLocaleDateString("nl-BE");
            const notesHtml = w.notes ? `<p class="muted">${w.notes}</p>` : "";
            const exercisesHtml = w.exercises
                .map((ex) => `<li>${ex.name}: ${ex.sets} x ${ex.reps} @ ${ex.weightKg} kg</li>`)
                .join("");

            li.innerHTML = `
                <div class="workout-card-content">
                    <div class="workout-header">
                        <div>
                            <strong>${w.title}</strong> <small class="muted">(${dateStr})</small>
                        </div>
                        <button class="btn btn-danger delete-workout-btn">Verwijder</button>
                    </div>
                    ${notesHtml}
                    <ul class="exercise-sublist">${exercisesHtml}</ul>
                </div>
            `;

            li.querySelector(".delete-workout-btn").addEventListener("click", () => deleteWorkout(w.id));
            workoutsList.appendChild(li);
        });
    } catch (err) {
        showAlert(err.message, "error");
    }
}

workoutForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = document.getElementById("workout-title").value.trim();
    const notes = document.getElementById("workout-notes").value.trim() || null;

    const exerciseRows = exercisesContainer.querySelectorAll(".exercise-row");
    const exercises = Array.from(exerciseRows).map((row) => ({
        name: row.querySelector(".ex-name").value.trim(),
        sets: parseInt(row.querySelector(".ex-sets").value, 10),
        reps: parseInt(row.querySelector(".ex-reps").value, 10),
        weightKg: parseFloat(row.querySelector(".ex-weight").value)
    }));

    try {
        await apiRequest("/api/workouts", {
            method: "POST",
            body: JSON.stringify({ title, notes, exercises })
        });
        workoutForm.reset();
        exercisesContainer.innerHTML = "";
        addExerciseRow();
        showAlert("Workout opgeslagen!", "success");
        await loadWorkouts();
    } catch (err) {
        showAlert(err.message, "error");
    }
});

async function deleteWorkout(id) {
    try {
        await apiRequest(`/api/workouts/${id}`, { method: "DELETE" });
        await loadWorkouts();
    } catch (err) {
        showAlert(err.message, "error");
    }
}

function startSessionTimer() {
    if (sessionInterval) clearInterval(sessionInterval);

    const updateTimer = () => {
        const exp = getSessionExpiration();
        if (!exp) {
            sessionTimer.textContent = "";
            return;
        }
        const diffMs = exp - new Date();
        if (diffMs <= 0) {
            clearInterval(sessionInterval);
            logout("Je sessie is verlopen. Log opnieuw in.");
            return;
        }
        const totalMinutes = Math.floor(diffMs / 60000);
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;
        sessionTimer.textContent = `Sessie: ${hours}u ${minutes}m`;
    };

    updateTimer();
    sessionInterval = setInterval(updateTimer, 30000);
}

async function loadAdminUsers() {
    try {
        const users = await apiRequest("/api/admin/users");
        adminUsersList.innerHTML = "";

        users.forEach((u) => {
            const li = document.createElement("li");
            const rolesStr = u.roles.join(", ");
            li.innerHTML = `
                <div>
                    <strong>${u.email}</strong> <span class="badge ${u.roles.includes("Admin") ? "badge-admin" : "badge-user"}">${rolesStr}</span>
                    <br><small class="muted">Workouts: ${u.workoutCount} &bull; Metingen: ${u.bodyMetricCount}</small>
                </div>
            `;
            adminUsersList.appendChild(li);
        });
    } catch (err) {
        showAlert(err.message, "error");
    }
}

exportWorkoutsBtn.addEventListener("click", async () => {
    try {
        const response = await fetch("/api/workouts/export", {
            headers: { "Authorization": `Bearer ${getToken()}` }
        });

        if (!response.ok) {
            throw new Error("Exporteren mislukt.");
        }

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "titantracker-workouts.csv";
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
    } catch (err) {
        showAlert(err.message, "error");
    }
});

// ================= HOOFDFUNCTIE =================
function updateUI() {
    const token = getToken();
    if (token) {
        authSection.classList.add("hidden");
        dashboardSection.classList.remove("hidden");
        userNav.classList.remove("hidden");
        userEmailDisplay.textContent = getUserEmail();

        const roles = getUserRoles();
        const isAdmin = roles.includes("Admin");
        userRoleBadge.textContent = isAdmin ? "Admin" : "User";
        userRoleBadge.className = `badge ${isAdmin ? "badge-admin" : "badge-user"}`;

        startSessionTimer();

        if (exercisesContainer.children.length === 0) {
            addExerciseRow();
        }

        loadMetrics();
        loadWorkouts();

        if (isAdmin) {
            adminSection.classList.remove("hidden");
            loadAdminUsers();
        } else {
            adminSection.classList.add("hidden");
        }
    } else {
        if (sessionInterval) clearInterval(sessionInterval);
        authSection.classList.remove("hidden");
        dashboardSection.classList.add("hidden");
        userNav.classList.add("hidden");
        adminSection.classList.add("hidden");
    }
}

updateUI();