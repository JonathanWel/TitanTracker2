# TitanTracker 2.0 — Project Brain & Handover

> **VERPLICHTE AI-INSTRUCTIE (LEES DIT EERST):**
> 1. Gebruik dit bestand als je volledige geheugen van dit project en van Jonathan als ontwikkelaar.
> 2. **Na ELKE afgeronde stap of feature** (bijv. na het loginscherm, na BodyMetrics UI, etc.) **MOET** je een bijgewerkte versie van dit `PROJECT_BRAIN.md`-bestand genereren (bij voorkeur als downloadbaar `.md`-bestand zodat niets wordt afgekapt op mobiel).
> 3. **BELANGRIJK BIJ UPDATES:** Behoud **ALLES** wat er al in dit bestand staat (persoonlijke context, leerstijl, technische keuzes, Cegeka-feedback, weekplanning, opgeloste bugs, eerdere architectuur) en **breid het alleen maar uit** met de nieuwe code-details, opgeloste fouten en volgende stappen. Kort dus nooit eerdere context in!

---

## 1. Persoonlijke Context & Leerdoel
- **Wie ben ik:** Jonathan, senior .NET developer bij **Cegeka** (15+ jaar ervaring op o.a. SGS / SAMAN), bezig met een gerichte omschakeling van legacy .NET naar modern Full-Stack Development.
- **Harde deadline:** **1 januari 2027** (22 dagen vanaf 10 december 2026 — realistische 3-wekenplanning).
- **Doel:** Tegen 1 januari een volledig werkende, zelfgebouwde en live gedeployde full-stack applicatie (*TitanTracker 2.0*) hebben én alle moderne concepten van binnen en buiten snappen om zelfverzekerd te zijn tijdens klant-intakes (Cegeka-cv is al bijgewerkt in overleg met Horejah).
- **Mijn leerstijl & coachingsregels (strikt volgen!):**
  - **Jij bent de gids:** Ik wil niet in het diepe gegooid worden zonder richting; jij geeft telkens aan wat de volgende stap is.
  - **Kleine, behapbare stappen:** Bouw stap voor stap op (geen 5 grote bestanden tegelijk).
  - **Maak de brug met mijn achtergrond:** Leg moderne concepten (Minimal APIs, JWT, Vanilla JS SPA) regelmatig uit door kort te verwijzen naar hoe het werkt t.o.v. klassiek/legacy .NET, en onderbouw *waarom* een keuze senior-niveau is.
  - **Altijd verifiëren met xUnit:** Bevestig elke backend-stap met concrete xUnit-tests zodat ik zeker weet dat alles klopt.
  - **Focus & prioriteit:** Eén volledig afgewerkte, live gedeployde app (met Vanilla JS SPA) vóór 1 januari gaat boven twee half afgewerkte frontends.
  - **Geduld & focus bij fouten:** Als ik vastloop, stel gerichte vragen of geef een heldere stap-voor-stap oplossing zonder te overweldigen.

## 2. Kennisprofiel: Wat beheers ik al vs. Waar heb ik extra aandacht nodig?
- **Sterke basis:** C#, objectgeoriënteerd denken, gelaagde architectuur (Models, DTO's, Services, Endpoints), basis EF Core, xUnit, en inmiddels ook **ASP.NET Core Identity + JWT + Claims-based data-isolatie**.
- **Aandachtspunten / Nog diepgaand in te oefenen:**
  - **Frontend SPA in puur JavaScript (ES6+) + HTML5/CSS3 (HUIDIGE FOCUS):** DOM-manipulatie, `fetch` met `Authorization: Bearer` headers, client-side routing en state-beheer zonder framework (expliciet advies van Cegeka vóór we eventueel ná 1 januari naar React/Angular kijken).
  - **Feature-based / Vertical Slice structuur:** Het verschil tussen technische mappen (`Models/`, `Services/`, `Endpoints/`) en domein-/feature-mappen (`Features/BodyMetrics/`, `Features/Workouts/`, `Features/Auth/`).
  - **Geavanceerde LINQ & SQL:** `.Include()`, `.AsNoTracking()`, transacties en `async/await` best practices.
  - **Cloud & CI/CD:** Azure App Service / Docker / GitHub Actions in de praktijk opzetten.

## 3. Technische & Architectuurkeuzes (Het 'Waarom'-verhaal voor Intakes)
- **Visual Studio 2022:** De standaard enterprise IDE voor .NET-ontwikkeling bij Cegeka-klanten; biedt krachtige debugging, geïntegreerde Test Explorer (xUnit), Git-integratie en directe Azure-publicatietools.
- **.NET 9 & Minimal APIs:** Gekozen omdat .NET 9 de meest recente performance- en security-verbeteringen biedt (zoals ingebouwde OpenAPI-ondersteuning via `AddOpenApi()`). Minimal APIs vermijden de zware boilerplate van traditionele MVC Controllers (`ControllerBase`), wat resulteert in snellere endpoints en lichtere microservices — terwijl we de businesslogica wél netjes gescheiden houden in Services & DTO's.
- **SQLite (lokaal) + EF Core:** Lichtgewicht, file-based database (`titantracker2.db`) zonder zware lokale SQL Server-installatie, ideaal voor snelle iteraties en unit/integratietests. Dankzij EF Core Code-First Migrations kunnen we later moeiteloos overschakelen naar Azure SQL Database in productie.
- **Stateless JWT + ASP.NET Core Identity:**
  - *Identity* (`IdentityDbContext`, `UserManager`) verzorgt gebruikersopslag en veilige wachtwoord-hashing tijdens `/register` en `/login`.
  - *JWT* is het *stateless* cryptografisch ondertekende toegangsbewijs met `ClaimTypes.NameIdentifier` (`UserId`) dat bij elke vervolg-request via `Authorization: Bearer <token>` wordt meegestuurd. In tegenstelling tot klassieke server-side `Session` in legacy .NET WebForms/MVC hoeft de server niets in het geheugen vast te houden.
- **Frontend SPA in Puur JavaScript (ES6+), HTML5 & CSS3:** Bewust gekozen (op advies van Cegeka) om eerst de kernprincipes van een Single Page Application te beheersen (DOM-manipulatie, `fetch` API, async/await, client-side routing en token-beheer) zonder dat een framework dit verbergt.
- **xUnit:** De moderne, lichtgewicht teststandaard in het .NET-ecosysteem (vervangt oudere MSTest-patronen) met betere isolatie per testrun.
- **Cegeka Architectuur-feedback (Feature-based / Vertical Slices):** Cegeka gaf aan dat de huidige opdeling al erg sterk is om mee verder te werken, maar tipte om ook te kijken naar een *feature-based / verticale* opdeling (waarbij `BodyMetrics`, `Workouts` en `Auth` elk hun eigen domeinmap hebben met eigen model, DTO, service en endpoints) in plaats van alles per technische laag bij elkaar te zetten.

## 4. Architectuur & Exacte Codebase (`TitanTracker2`)
- **Backend (`TitanTracker2.Server`):** .NET 9 Minimal API + SQLite (`titantracker2.db`).
  - `Data/AppDbContext.cs`: Erft van `IdentityDbContext` met DbSets voor `BodyMetrics`, `Exercises`, `Workouts`.
  - `Models/`:
    - `BodyMetric` (`Id`, `Date`, `WeightKg`, `BodyFatPercentage`, `Note`, `UserId`)
    - `Workout` (`Id`, `Date`, `Title`, `Notes`, `Exercises`, `UserId`)
    - `Exercise` (`Id`, `Name`, `Sets`, `Reps`, `WeightKg`, `WorkoutId`, `Workout`)
  - `DTOs/`:
    - `AuthDtos.cs` (`RegisterRequest`, `LoginRequest`, `AuthResponse(Token, Expiration)`)
    - `BodyMetricDtos.cs` (`CreateBodyMetricRequest`, `BodyMetricResponse`)
    - `WorkoutDtos.cs` (`CreateWorkoutRequest`, `WorkoutResponse`, `ExerciseResponse`)
  - `Services/`:
    - `IBodyMetricService` / `BodyMetricService(AppDbContext db, IHttpContextAccessor httpContextAccessor)`: Filtert alle CRUD-operaties (`GetAllAsync`, `GetByIdAsync`, `CreateAsync`, `DeleteAsync`) strikt op `CurrentUserId` (`ClaimTypes.NameIdentifier`).
    - `IWorkoutService` / `WorkoutService(AppDbContext db, IHttpContextAccessor httpContextAccessor)`: Filtert alle CRUD-operaties (`GetAllAsync`, `CreateAsync`, `DeleteAsync`) strikt op `CurrentUserId`, inclusief `.Include(w => w.Exercises)`.
  - `Endpoints/`:
    - `AuthEndpoints.cs`: `POST /api/auth/register` en `POST /api/auth/login` (genereert JWT met `ClaimTypes.NameIdentifier` en `ClaimTypes.Email`).
    - `BodyMetricEndpoints.cs`: `/api/body-metrics` met `.RequireAuthorization()`.
    - `WorkoutEndpoint.cs`: `/api/workouts` met `.RequireAuthorization()`.
  - `Program.cs`: Geconfigureerd met `AddIdentityCore`, `AddJwtBearer`, `UseAuthentication()`, `UseAuthorization()`, `UseDefaultFiles()`, `UseStaticFiles()`, `MapFallbackToFile("/index.html")`.
- **Frontend (`TitanTracker2.client`):** Staat al als project in de solution; hierin bouwen we nu de Vanilla JS (ES6+ modules) + HTML5/CSS3 SPA.
- **Tests (`TitanTracker2.Tests`):** `ServiceTests.cs` met **xUnit** (met mock `IHttpContextAccessor` / testgebruiker).

## 5. Voortgang & Logboek van Struikelblokken
- **Afgerond & gecommit in `master`:**
  - `bd2b4a16` / `45425638`: Projectstructuur (`Client`, `Server`, `Tests`).
  - `98058fd4`: Models, EF Core `InitialCreate` migration, DTO's en Services.
  - `8157ee3d` / `0ef8f115`: Volledige Layer 1 Minimal API endpoints (incl. `GetByIdAsync`) en bijbehorende xUnit-tests.
  - **10 dec 2026 — Stap 1 Afgerond:** ASP.NET Core Identity + JWT-authenticatie (`AuthDtos.cs`, `AuthEndpoints.cs`), `UserId`-koppeling op `BodyMetric` & `Workout`, migration, data-isolatie via `IHttpContextAccessor` + `ClaimTypes.NameIdentifier` in zowel `BodyMetricService` als `WorkoutService`, en xUnit-tests met mock user.
- **Opgeloste struikelblokken (10 dec 2026):**
  - *`.http`-testbestand met JWT:* Data-isolatie leek eerst te falen doordat bovenaan het `.http`-bestand een hardcoded `@token` van User A stond, en omdat `# @name loginUserA` een `#` nodig heeft als comment-directive in Visual Studio `.http`-bestanden + de exacte route (`/api/auth/login`). Opgelost en geverifieerd: User B krijgt nu netjes een lege lijst `[]`.

## 6. Realistische Weekplanning & Master Stappenplan richting 1 januari 2027
- [x] **Week 1 (10 – 16 dec) — Stap 1 (Backend Security & Data-isolatie):** Afgerond op 10 dec 2026! (Voorliggend op schema).
- [ ] **Week 2 (start vervroegd op 10 dec!) — Stap 2 (Vanilla JS + HTML5/CSS3 SPA):**
  - In `TitanTracker2.client` een complete SPA bouwen in **puur JavaScript (ES6+ modules), HTML5 en CSS3**:
    - Stap 2.1: Projectopzet (`index.html`, `styles.css`, `app.js`, `api.js`) & checken hoe `TitanTracker2.client` samenwerkt met `TitanTracker2.Server` (CORS of static files).
    - Stap 2.2: Login- en registratiescherm + JWT opslaan in `localStorage` + uitloggen.
    - Stap 2.3: Dashboard voor **BodyMetrics** (lijst ophalen met `Bearer`-token, nieuwe meting toevoegen, verwijderen).
    - Stap 2.4: Dashboard voor **Workouts** (lijst met oefeningen tonen, nieuwe workout + oefeningen aanmaken, verwijderen). *(Na afronding: `PROJECT_BRAIN.md` uitbreiden!)*
- [ ] **Week 3 (24 – 31 dec) — Stap 3 & 4 (Cloud Deployment & Intake-verdieping):**
  - Applicatie live deployen naar **Azure App Service** (evt. met Docker & GitHub Actions CI/CD) + gerichte verdieping op LINQ/SQL (`.Include()`, `.AsNoTracking()`, transacties, error handling) en bespreken/toepassen van Feature-based/Vertical Slices. *(Bonus ná 1 jan: tweede frontend-versie in Angular/React).* *(Na afronding: `PROJECT_BRAIN.md` uitbreiden!)*
