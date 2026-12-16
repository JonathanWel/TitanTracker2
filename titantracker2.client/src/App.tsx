import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import Chart from "chart.js/auto";
import { saveAuth, getToken, getUserEmail, getUserRoles, clearAuth, apiRequest } from "./api";
import type { BodyMetric, Workout, Exercise, AdminUserSummary } from "./types";

export function App() {
    // Auth state
    const [token, setToken] = useState<string | null>(getToken());
    const [isRegisterMode, setIsRegisterMode] = useState(false);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [alert, setAlert] = useState<{ message: string; type: "error" | "success" } | null>(null);

    // Dashboard data state
    const [metrics, setMetrics] = useState<BodyMetric[]>([]);
    const [workouts, setWorkouts] = useState<Workout[]>([]);
    const [adminUsers, setAdminUsers] = useState<AdminUserSummary[]>([]);
    const chartCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const chartInstanceRef = useRef<Chart | null>(null);

    useEffect(() => {
        if (!chartCanvasRef.current) return;

        if (chartInstanceRef.current) {
            chartInstanceRef.current.destroy();
            chartInstanceRef.current = null;
        }

        if (metrics.length === 0) return;

        const sorted = [...metrics].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        const labels = sorted.map((m) => new Date(m.date).toLocaleDateString("nl-BE"));
        const weights = sorted.map((m) => m.weightKg);
        const bodyFats = sorted.map((m) => m.bodyFatPercentage);

        chartInstanceRef.current = new Chart(chartCanvasRef.current, {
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
                        yAxisID: "y",
                    },
                    {
                        label: "Vet %",
                        data: bodyFats,
                        borderColor: "#f59e0b",
                        backgroundColor: "rgba(245, 158, 11, 0.15)",
                        tension: 0.3,
                        spanGaps: true,
                        yAxisID: "y1",
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { type: "linear", position: "left", grace: "15%", title: { display: true, text: "Kg" } },
                    y1: {
                        type: "linear",
                        position: "right",
                        grace: "15%",
                        grid: { drawOnChartArea: false },
                        title: { display: true, text: "Vet %" },
                    },
                },
            },
        });
    }, [metrics]);

    // BodyMetric form state
    const [weightKg, setWeightKg] = useState("");
    const [bodyFat, setBodyFat] = useState("");
    const [metricNote, setMetricNote] = useState("");

    // Workout form state
    const [workoutTitle, setWorkoutTitle] = useState("");
    const [workoutNotes, setWorkoutNotes] = useState("");
    const [exercises, setExercises] = useState<Exercise[]>([
        { name: "", sets: 3, reps: 10, weightKg: 0 },
    ]);

    const roles = getUserRoles();
    const isAdmin = roles.includes("Admin");

    function showAlert(message: string, type: "error" | "success" = "error") {
        setAlert({ message, type });
        setTimeout(() => setAlert(null), 5000);
    }

    function handleLogout(msg?: string) {
        clearAuth();
        setToken(null);
        setMetrics([]);
        setWorkouts([]);
        setAdminUsers([]);
        if (msg) showAlert(msg, "error");
    }

    useEffect(() => {
        const onExpired = () => handleLogout("Je sessie is verlopen. Log opnieuw in.");
        window.addEventListener("auth:expired", onExpired);
        return () => window.removeEventListener("auth:expired", onExpired);
    }, []);

    useEffect(() => {
        if (!token) return;
        loadAllData();
    }, [token]);

    async function loadAllData() {
        try {
            const [mData, wData] = await Promise.all([
                apiRequest<BodyMetric[]>("/api/body-metrics"),
                apiRequest<Workout[]>("/api/workouts"),
            ]);
            setMetrics(mData);
            setWorkouts(wData);

            if (isAdmin) {
                const usersData = await apiRequest<AdminUserSummary[]>("/api/admin/users");
                setAdminUsers(usersData);
            }
        } catch (err) {
            showAlert((err as Error).message, "error");
        }
    }

    async function handleAuthSubmit(e: SyntheticEvent<HTMLFormElement>) {
        e.preventDefault();
        try {
            if (isRegisterMode) {
                await apiRequest("/api/auth/register", {
                    method: "POST",
                    body: JSON.stringify({ email: email.trim(), password }),
                });
                showAlert("Account aangemaakt! Je kunt nu inloggen.", "success");
                setIsRegisterMode(false);
            } else {
                const res = await apiRequest<{ token: string }>("/api/auth/login", {
                    method: "POST",
                    body: JSON.stringify({ email: email.trim(), password }),
                });
                saveAuth(res.token, email.trim());
                setToken(res.token);
                setPassword("");
            }
        } catch (err) {
            showAlert((err as Error).message, "error");
        }
    }

    async function handleAddMetric(e: SyntheticEvent<HTMLFormElement>) {
        e.preventDefault();
        try {
            await apiRequest("/api/body-metrics", {
                method: "POST",
                body: JSON.stringify({
                    weightKg: parseFloat(weightKg),
                    bodyFatPercentage: bodyFat ? parseFloat(bodyFat) : null,
                    note: metricNote.trim() || null,
                }),
            });
            setWeightKg("");
            setBodyFat("");
            setMetricNote("");
            showAlert("Meting opgeslagen!", "success");
            setMetrics(await apiRequest<BodyMetric[]>("/api/body-metrics"));
        } catch (err) {
            showAlert((err as Error).message, "error");
        }
    }

    async function handleDeleteMetric(id: number) {
        try {
            await apiRequest(`/api/body-metrics/${id}`, { method: "DELETE" });
            setMetrics(metrics.filter((m) => m.id !== id));
        } catch (err) {
            showAlert((err as Error).message, "error");
        }
    }

    function updateExercise(index: number, field: keyof Exercise, value: string | number) {
        setExercises(
            exercises.map((ex, i) => (i === index ? { ...ex, [field]: value } : ex))
        );
    }

    async function handleAddWorkout(e: SyntheticEvent<HTMLFormElement>) {
        e.preventDefault();
        try {
            await apiRequest("/api/workouts", {
                method: "POST",
                body: JSON.stringify({
                    title: workoutTitle.trim(),
                    notes: workoutNotes.trim() || null,
                    exercises,
                }),
            });
            setWorkoutTitle("");
            setWorkoutNotes("");
            setExercises([{ name: "", sets: 3, reps: 10, weightKg: 0 }]);
            showAlert("Workout opgeslagen!", "success");
            setWorkouts(await apiRequest<Workout[]>("/api/workouts"));
        } catch (err) {
            showAlert((err as Error).message, "error");
        }
    }

    async function handleDeleteWorkout(id: number) {
        try {
            await apiRequest(`/api/workouts/${id}`, { method: "DELETE" });
            setWorkouts(workouts.filter((w) => w.id !== id));
        } catch (err) {
            showAlert((err as Error).message, "error");
        }
    }

    return (
        <>
            <nav className="navbar">
                <div className="container nav-content">
                    <h1>
                        TitanTracker 2.0{" "}
                        <small style={{ fontSize: "0.75rem", color: "#38bdf8" }}>(React + TS)</small>
                    </h1>
                    {token && (
                        <div id="user-nav">
                            <span>{getUserEmail()}</span>
                            <span className={`badge ${isAdmin ? "badge-admin" : "badge-user"}`}>
                                {isAdmin ? "Admin" : "User"}
                            </span>
                            <button className="btn btn-secondary" onClick={() => handleLogout()}>
                                Uitloggen
                            </button>
                        </div>
                    )}
                </div>
            </nav>

            <main className="container">
                {alert && <div className={`alert ${alert.type}`}>{alert.message}</div>}

                {!token ? (
                    <section id="auth-section" className="card">
                        <div className="tabs">
                            <button
                                className={`tab ${!isRegisterMode ? "active" : ""}`}
                                onClick={() => setIsRegisterMode(false)}
                            >
                                Inloggen
                            </button>
                            <button
                                className={`tab ${isRegisterMode ? "active" : ""}`}
                                onClick={() => setIsRegisterMode(true)}
                            >
                                Registreren
                            </button>
                        </div>

                        <form onSubmit={handleAuthSubmit}>
                            <div className="form-group">
                                <label>E-mailadres</label>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Wachtwoord</label>
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />
                            </div>
                            <button type="submit" className="btn btn-primary">
                                {isRegisterMode ? "Account aanmaken" : "Inloggen"}
                            </button>
                        </form>
                    </section>
                ) : (
                    <section id="dashboard-section">
                        <div className="grid">
                            {/* Lichaamsmetingen */}
                            <div className="card">
                                <h2>⚖️ Lichaamsmetingen</h2>
                                <form className="inline-form" onSubmit={handleAddMetric}>
                                    <div className="form-row-2">
                                        <input
                                            type="number"
                                            step="0.1"
                                            placeholder="Gewicht (kg)"
                                            value={weightKg}
                                            onChange={(e) => setWeightKg(e.target.value)}
                                            required
                                        />
                                        <input
                                            type="number"
                                            step="0.1"
                                            placeholder="Vet % (optioneel)"
                                            value={bodyFat}
                                            onChange={(e) => setBodyFat(e.target.value)}
                                        />
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="Notitie (bv. Nuchter gewogen)"
                                        value={metricNote}
                                        onChange={(e) => setMetricNote(e.target.value)}
                                    />
                                    <button type="submit" className="btn btn-primary">
                                        Meting opslaan
                                    </button>
                                </form>

                                {metrics.length > 0 && (
                                    <div className="chart-box">
                                        <canvas ref={chartCanvasRef} />
                                    </div>
                                )}

                                <ul className="item-list">
                                    {metrics.length === 0 ? (
                                        <li className="muted">Nog geen metingen geregistreerd.</li>
                                    ) : (
                                        metrics.map((m) => (
                                            <li key={m.id}>
                                                <div>
                                                    <strong>{m.weightKg} kg</strong>
                                                    {m.bodyFatPercentage !== null && ` • ${m.bodyFatPercentage}% vet`}{" "}
                                                    <small className="muted">
                                                        ({new Date(m.date).toLocaleDateString("nl-BE")})
                                                    </small>
                                                    {m.note && (
                                                        <>
                                                            <br />
                                                            <small className="muted">{m.note}</small>
                                                        </>
                                                    )}
                                                </div>
                                                <button
                                                    className="btn btn-danger"
                                                    onClick={() => handleDeleteMetric(m.id)}
                                                >
                                                    Verwijder
                                                </button>
                                            </li>
                                        ))
                                    )}
                                </ul>
                            </div>

                            {/* Workouts */}
                            <div className="card">
                                <h2>🏋️ Workouts</h2>
                                <form className="inline-form" onSubmit={handleAddWorkout}>
                                    <input
                                        type="text"
                                        placeholder="Titel (bv. Upper Body)"
                                        value={workoutTitle}
                                        onChange={(e) => setWorkoutTitle(e.target.value)}
                                        required
                                    />
                                    <input
                                        type="text"
                                        placeholder="Notities (optioneel)"
                                        value={workoutNotes}
                                        onChange={(e) => setWorkoutNotes(e.target.value)}
                                    />

                                    <div className="exercises-box">
                                        {exercises.map((ex, idx) => (
                                            <div className="exercise-row" key={idx}>
                                                <input
                                                    type="text"
                                                    placeholder="Oefening (bv. Bench Press)"
                                                    value={ex.name}
                                                    onChange={(e) => updateExercise(idx, "name", e.target.value)}
                                                    required
                                                />
                                                <input
                                                    type="number"
                                                    placeholder="Sets"
                                                    min={1}
                                                    value={ex.sets}
                                                    onChange={(e) =>
                                                        updateExercise(idx, "sets", parseInt(e.target.value) || 1)
                                                    }
                                                    required
                                                />
                                                <input
                                                    type="number"
                                                    placeholder="Reps"
                                                    min={1}
                                                    value={ex.reps}
                                                    onChange={(e) =>
                                                        updateExercise(idx, "reps", parseInt(e.target.value) || 1)
                                                    }
                                                    required
                                                />
                                                <input
                                                    type="number"
                                                    step="0.5"
                                                    placeholder="Kg"
                                                    min={0}
                                                    value={ex.weightKg}
                                                    onChange={(e) =>
                                                        updateExercise(idx, "weightKg", parseFloat(e.target.value) || 0)
                                                    }
                                                    required
                                                />
                                                <button
                                                    type="button"
                                                    className="btn btn-danger"
                                                    onClick={() =>
                                                        exercises.length > 1
                                                            ? setExercises(exercises.filter((_, i) => i !== idx))
                                                            : showAlert(
                                                                "Een workout heeft minstens 1 oefening nodig.",
                                                                "error"
                                                            )
                                                    }
                                                >
                                                    X
                                                </button>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="btn-row">
                                        <button
                                            type="button"
                                            className="btn btn-secondary"
                                            onClick={() =>
                                                setExercises([
                                                    ...exercises,
                                                    { name: "", sets: 3, reps: 10, weightKg: 0 },
                                                ])
                                            }
                                        >
                                            + Oefening toevoegen
                                        </button>
                                        <button type="submit" className="btn btn-primary">
                                            Workout opslaan
                                        </button>
                                    </div>
                                </form>

                                <ul className="item-list">
                                    {workouts.length === 0 ? (
                                        <li className="muted">Nog geen workouts geregistreerd.</li>
                                    ) : (
                                        workouts.map((w) => (
                                            <li key={w.id}>
                                                <div className="workout-card-content">
                                                    <div className="workout-header">
                                                        <div>
                                                            <strong>{w.title}</strong>{" "}
                                                            <small className="muted">
                                                                ({new Date(w.date).toLocaleDateString("nl-BE")})
                                                            </small>
                                                        </div>
                                                        <button
                                                            className="btn btn-danger"
                                                            onClick={() => handleDeleteWorkout(w.id)}
                                                        >
                                                            Verwijder
                                                        </button>
                                                    </div>
                                                    {w.notes && <p className="muted">{w.notes}</p>}
                                                    <ul className="exercise-sublist">
                                                        {w.exercises.map((ex, i) => (
                                                            <li key={ex.id ?? i}>
                                                                {ex.name}: {ex.sets} x {ex.reps} @ {ex.weightKg} kg
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            </li>
                                        ))
                                    )}
                                </ul>
                            </div>
                        </div>

                        {isAdmin && (
                            <section className="card">
                                <h2>🛡️ Admin Gebruikersoverzicht</h2>
                                <p className="muted">
                                    Alleen zichtbaar en toegankelijk voor gebruikers met de rol{" "}
                                    <strong>Admin</strong>.
                                </p>
                                <ul className="item-list">
                                    {adminUsers.map((u) => (
                                        <li key={u.id}>
                                            <div>
                                                <strong>{u.email}</strong>{" "}
                                                <span
                                                    className={`badge ${u.roles.includes("Admin") ? "badge-admin" : "badge-user"
                                                        }`}
                                                >
                                                    {u.roles.join(", ")}
                                                </span>
                                                <br />
                                                <small className="muted">
                                                    Workouts: {u.workoutCount} • Metingen: {u.bodyMetricCount}
                                                </small>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        )}
                    </section>
                )}
            </main>
        </>
    );
}

export default App;
