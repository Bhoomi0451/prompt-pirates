# CODE ARMADA – System Architecture Documentation

**Project:** CODE ARMADA – AI-Powered Coding Battle Arena  
**Target Audience:** B.Tech CSE Major Project Evaluation, Demonstration & Viva  

---

## 1. System Overview

**CODE ARMADA** is a full-stack MERN competitive coding and technical evaluation platform. It combines:
- **DSA Practice Arena** with an embedded Monaco Editor and isolated test-case execution.
- **Real-Time 1v1 Coding Battles** powered by Socket.IO, server-synchronized timers, and a 3-strike anti-cheating monitor.
- **AI-Powered Technical Interviews** & **AI Code Reviewer** using Groq LLM (`llmProviderService.js`) to test whether candidates genuinely understand the code they submitted.
- **ELO Rating System**, **Personal Skill Analysis & Learning Roadmap**, and a **Role-Based Admin Portal**.

### Implementation Status Summary

| Capability | Status | Notes |
|---|---|---|
| User Auth, JWT, Profile, Question Bank (32 DSA problems) | **Implemented** | `authController.js`, `problemController.js`, `seedProblems.js` |
| Practice Mode & Monaco Editor (JS, Python, C++, Java UI) | **Implemented** | Native isolated JS worker; Python via host `python3`; C++/Java require host/Docker compilers |
| Real-Time 1v1 Matchmaking & Private Rooms | **Implemented** | `matchmakingService.js`, `battleController.js`, `socket.js` |
| Isolated Child-Process Execution Worker | **Implemented** | `executionWorker.js` (`env: {}`, `--max-old-space-size=128`); Docker-based container isolation is **Planned** |
| Anti-Cheating (Tab/Focus Detection & 3-Strike Forfeit) | **Implemented** | Server deduplication + `BattleViolation` persistence |
| AI Technical Interview & AI Code Reviewer (Groq API) | **Implemented** | `aiInterviewService.js`, `codeReviewService.js`, `llmProviderService.js` |
| 60/40 Final Scoring, Winner Declaration & ELO System | **Implemented** | `finalScoringService.js`, `eloService.js`, `RatingHistory` |
| Personal Skill Analysis & Learning Roadmap | **Implemented** | `skillAnalysisService.js`, `UserSkill`, `SkillRecommendation` |
| Dedicated Admin Portal & Audit Logs | **Implemented** | `/admin/*` routes, `adminController.js`, `AdminAuditLog` |
| Email Delivery for Forgot Password | **Planned** | `forgotPassword` prepares reset token in DB; SMTP email dispatch is **Planned** |

---

## 2. High-Level Architecture

CODE ARMADA follows a decoupled **Client–Server–Worker–Database–LLM** architecture:
- **Presentation Layer (`frontend/`)**: React 18 + Vite SPA styled with Tailwind CSS, using Axios for REST calls, `socket.io-client` for real-time battle events, and `@monaco-editor/react` for code editing.
- **Application & Real-Time Layer (`backend/`)**: Express.js REST API + Socket.IO server sharing the same HTTP server (`server.js`).
- **Execution Isolation Layer (`backend/services/executionWorker.js`)**: Separate Node.js child process spawned with empty environment variables (`env: {}`), memory cap (`--max-old-space-size=128`), and `vm` sandbox.
- **Persistence Layer (`MongoDB + Mongoose`)**: 16 Mongoose models storing users, problems, battles, submissions, violations, code analyses, interviews, scorecards, ELO history, code reviews, skills, audit logs, and platform settings.
- **External AI Layer (`Groq API`)**: Accessed exclusively from the backend via `llmProviderService.js` using `GROQ_API_KEY`.

```mermaid
flowchart TB
    User["Developer Browser (React + Vite + Monaco Editor)"]
    Admin["Admin Browser (Admin Portal /admin/*)"]

    subgraph Backend["Node.js + Express + Socket.IO Server (backend/server.js)"]
        REST["REST API Routes (/api/*)"]
        WS["Socket.IO Gateway (config/socket.js)"]
        Services["Business Services (Matchmaking, ELO, Scoring, Violation, Skills)"]
        LLM["LLM Provider Abstraction (services/llmProviderService.js)"]
        ExecSvc["Execution Service (services/executionService.js)"]
    end

    Worker["Isolated Child Process Worker (services/executionWorker.js)"]
    Docker["Docker Sandbox Containers (Planned)"]
    DB[("MongoDB Database (16 Mongoose Collections)")]
    Groq["Groq Cloud LLM API"]

    User <-->|"HTTPS / Axios REST"| REST
    User <-->|"WebSocket / Socket.IO"| WS
    Admin <-->|"HTTPS / Admin JWT"| REST

    REST --> Services
    WS --> Services
    Services --> DB
    Services --> LLM
    Services --> ExecSvc
    ExecSvc -->|"spawn env:{}"| Worker
    ExecSvc -.->|"Planned"| Docker
    LLM -->|"HTTPS + Bearer Key"| Groq
```

---

## 3. Frontend Architecture

The frontend (`code-armada/frontend/src/`) is organized by responsibility:
- **`services/`**: API communication isolated from UI (`api.js` Axios instance with JWT interceptor, `authService.js`, `battleService.js`, `interviewService.js`, `codeReviewService.js`, `skillService.js`, `adminService.js`, `socketService.js`).
- **`context/` & `hooks/`**: `AuthContext.jsx` and `useAuth.js` manage JWT persistence (`code_armada_token` in `localStorage`) and authenticated user state.
- **`components/`**: Reusable UI primitives (`Navbar.jsx`, `ProtectedRoute.jsx`, `AdminRoute.jsx`, `StatCard.jsx`, `DifficultyBadge.jsx`, `StatusBadge.jsx`, `TierBadge.jsx`, `LoadingSpinner.jsx`, `EmptyState.jsx`).
- **`layouts/`**: `MainLayout.jsx` (User Arena) and `AdminLayout.jsx` (Admin Console sidebar).
- **`pages/`**: 18 user pages and 9 admin pages under `pages/admin/`.

```mermaid
flowchart LR
    ReactUI["React Pages & Components (Kirti)"] -->|"Code State"| Monaco["Monaco Editor (Priya)"]
    ReactUI -->|"REST Calls"| Axios["services/api.js + Domain Services"]
    ReactUI -->|"Real-Time Events"| SocketClient["services/socketService.js (Bhoomi)"]
    Axios -->|"HTTP + JWT"| ExpressAPI["Express REST API (/api/*)"]
    SocketClient <-->|"WSS + JWT Auth"| SocketServer["Socket.IO Server (config/socket.js)"]
    ExpressAPI --> Mongo[("MongoDB")]
    SocketServer --> Mongo
```

---

## 4. Backend Architecture

The backend (`code-armada/backend/`) follows a layered **Routes → Middleware → Controllers → Services → Models** pattern:
- **`routes/`**: 9 Express route files (`authRoutes.js`, `userRoutes.js`, `problemRoutes.js`, `practiceRoutes.js`, `leaderboardRoutes.js`, `battleRoutes.js`, `interviewRoutes.js`, `codeReviewRoutes.js`, `skillRoutes.js`, `adminRoutes.js`).
- **`middleware/`**: `authMiddleware.js` (`protect`, `optionalAuth`, `adminOnly`, active status check) and `errorMiddleware.js` (`notFound`, `errorHandler`).
- **`controllers/`**: Request validation, authorization checks, and HTTP responses wrapped in `asyncHandler.js`.
- **`services/`**: Pure business logic (`matchmakingService.js`, `battleLifecycleService.js`, `violationService.js`, `executionService.js`, `battleEvaluationService.js`, `finalScoringService.js`, `eloService.js`, `codeAnalysisService.js`, `aiInterviewService.js`, `codeReviewService.js`, `skillAnalysisService.js`, `llmProviderService.js`).

---

## 5. Database Architecture

MongoDB is connected via Mongoose in `backend/config/db.js`. All 16 models reside in `backend/models/`:

| Model | Collection | Purpose |
|---|---|---|
| `User` | `users` | Account credentials (bcrypt), role (`user`/`admin`), status (`active`/`suspended`), ELO (`rating`, `highestRating`, `previousRating`, `lastRatingDelta`), W/L/D counts |
| `Problem` | `problems` | DSA problem statements, constraints, examples, `visibleTestCases`, `hiddenTestCases` (`select: false`), `starterCode`, `isPublished`, `isArchived` |
| `PracticeSubmission` | `practicesubmissions` | Practice attempts, test-case results, runtime, memory, score |
| `Battle` | `battles` | 1v1 battle participants, `battleType`, `inviteCode`, server timestamps (`startedAt`, `expiresAt`), lifecycle `status`, preliminary `result` |
| `BattleSubmission` | `battlesubmissions` | Battle code submissions with unique `{ battleId, userId }` index |
| `BattleViolation` | `battleviolations` | Anti-cheat strikes (`tab_hidden`, `window_blur`, `visibility_change`) and admin `reviewStatus` |
| `CodeAnalysis` | `codeanalyses` | Static + AI pre-interview analysis of algorithm, data structures, and Big-O complexity |
| `AIInterview` | `aiinterviews` | 5 generated questions, preserved `submittedAnswers`, rubric `individualEvaluations` (0–10), `totalInterviewScore` (0–40) |
| `BattleResult` | `battleresults` | Final 60/40 combined score breakdown, `finalWinnerId`, `resultType`, idempotent `ratingsApplied` flag |
| `Scorecard` | `scorecards` | Per-participant scorecard with unique `{ battleId, userId }` index |
| `RatingHistory` | `ratinghistories` | Per-battle ELO delta, expected score, actual score, K-factor |
| `CodeReview` | `codereviews` | AI Code Reviewer 100-point report across 6 categories |
| `UserSkill` | `userskills` | Aggregated per-topic accuracy, coding score, interview score, battle win rate |
| `SkillRecommendation` | `skillrecommendations` | Personalized improvement roadmap items with completion tracking |
| `PlatformSettings` | `platformsettings` | Singleton (`key: 'global'`) configurable battle, scoring, and ELO parameters |
| `AdminAuditLog` | `adminauditlogs` | Immutable trail of admin actions (`user`, `question`, `violation`, `settings`) |

```mermaid
erDiagram
    USER ||--o{ PRACTICE_SUBMISSION : submits
    USER ||--o{ BATTLE_SUBMISSION : submits
    USER ||--o{ BATTLE_VIOLATION : triggers
    USER ||--o{ AI_INTERVIEW : completes
    USER ||--o{ SCORECARD : receives
    USER ||--o{ RATING_HISTORY : tracks
    USER ||--o{ CODE_REVIEW : requests
    USER ||--o{ USER_SKILL : has
    USER ||--o{ SKILL_RECOMMENDATION : receives
    USER ||--o{ ADMIN_AUDIT_LOG : logs

    PROBLEM ||--o{ PRACTICE_SUBMISSION : tested_on
    PROBLEM ||--o{ BATTLE : assigned_to
    PROBLEM ||--o{ CODE_REVIEW : reviewed_for

    BATTLE ||--o{ BATTLE_SUBMISSION : contains
    BATTLE ||--o{ BATTLE_VIOLATION : records
    BATTLE ||--o{ CODE_ANALYSIS : analyzes
    BATTLE ||--o{ AI_INTERVIEW : conducts
    BATTLE ||--|| BATTLE_RESULT : produces
    BATTLE ||--o{ SCORECARD : generates
    BATTLE ||--o{ RATING_HISTORY : updates
```

---

## 6. Authentication Architecture

1. **Registration (`POST /api/auth/register`)**: Validates username/email/password, hashes password with `bcryptjs` (10 salt rounds in `User` pre-save hook), initializes ELO at `1000`, and returns a signed JWT (`JWT_SECRET`, `JWT_EXPIRES_IN`).
2. **Login (`POST /api/auth/login` & `POST /api/admin/login`)**: Compares bcrypt hash, verifies account `status !== 'suspended'` (and `role === 'admin'` for `/api/admin/login`), and issues JWT.
3. **Middleware (`middleware/authMiddleware.js`)**:
   - `protect`: Verifies `Bearer <token>`, loads user without password, rejects suspended accounts with `403`.
   - `adminOnly`: Rejects non-admin users with `403`.
   - Socket.IO handshake (`config/socket.js`) verifies `socket.handshake.auth.token` before allowing connection.

---

## 7. REST API Architecture

All REST endpoints are mounted under `/api` in `backend/server.js` with `helmet`, `cors`, `morgan`, and `express-rate-limit` (300 requests per 15 minutes):
- `/api/auth`: Register, Login, Forgot Password (token prep), Get Current User (`/me`)
- `/api/users`: Profile, Password Change, Dashboard Stats, Analytics
- `/api/problems`: Public Question Bank (excluding `hiddenTestCases` and unpublished/archived items) & Admin Problem Fetch
- `/api/practice`: Run Visible Tests, Submit & Persist, Submission History
- `/api/battles`: Random Matchmaking, Private Room Create/Join, Reconnect Active, History, Run/Submit, Violations, Scorecard
- `/api/interviews`: Start/Resume AI Interview, Submit Answer, Retry AI Evaluation, Complete Interview
- `/api/code-reviews`: Generate Review, List History, Get Single Review, Re-run Review
- `/api/skills`: Skill Analysis, Refresh Roadmap, Toggle Recommendation Completion
- `/api/leaderboard`: Global, Weekly, and Monthly ELO Rankings
- `/api/admin`: Admin Login, Dashboard, Users, Questions, Battles, Submissions, Violations, Interviews, Audit Logs, Settings

---

## 8. WebSocket Architecture

Socket.IO is initialized on the HTTP server in `backend/config/socket.js` and consumed by `frontend/src/services/socketService.js`.

- **Personal Rooms (`user:<userId>`)**: Joined automatically on authenticated connection for targeted matchmaking (`battle:matched`) and private strike warnings (`battle:violation`).
- **Battle Rooms (`battle:<battleId>`)**: Joined via `battle:join` after verifying the user is listed in `Battle.participants`.
- **Events**:
  - Client → Server: `battle:join`, `battle:leave_room`, `battle:ping`
  - Server → Client: `battle:matched`, `battle:countdown`, `battle:started`, `battle:connection_update`, `battle:submission_update`, `battle:violation`, `battle:terminated`, `battle:completed`, `battle:time_expired`

```mermaid
sequenceDiagram
    participant P1 as Player 1 Browser
    participant S as Socket.IO Server (config/socket.js)
    participant DB as MongoDB
    participant P2 as Player 2 Browser

    P1->>S: connect (auth.token)
    S-->>P1: join user:P1
    P2->>S: connect (auth.token)
    S-->>P2: join user:P2

    Note over P1,P2: Matchmaking / Private Room Join
    S-->>P1: battle:matched { battleId }
    S-->>P2: battle:matched { battleId }

    P1->>S: battle:join { battleId }
    S->>DB: Set P1 connected=true
    S-->>P1: ack { serverTime, status, expiresAt }
    S-->>P2: battle:connection_update { userId: P1, connected: true }

    P2->>S: battle:join { battleId }
    S->>DB: Set P2 connected=true
    S-->>P1: battle:connection_update { userId: P2, connected: true }

    S-->>P1: battle:countdown (5s)
    S-->>P2: battle:countdown (5s)
    S-->>P1: battle:started { startedAt, expiresAt, serverTime }
    S-->>P2: battle:started { startedAt, expiresAt, serverTime }
```

---

## 9. Matchmaking Workflow

Handled by `services/matchmakingService.js` and `controllers/battleController.js`:
1. `joinQueue(user)` first queries MongoDB (`findUserActiveBattle`) to prevent a user from joining multiple active battles.
2. Adds `{ userId, username, rating, joinedAt }` to the in-memory FIFO `queue` (preventing duplicate entries).
3. When `queue.length >= 2`, pops two players, selects a random published problem from MongoDB, creates a `Battle` (`battleType: 'random'`, `status: 'MATCHED'`), emits `battle:matched` to both `user:<id>` rooms, and triggers `startCountdownAndActivate(battle._id)`.

```mermaid
flowchart TD
    A["User clicks Find Opponent"] --> B["POST /api/battles/matchmaking/join"]
    B --> C{"Active Battle Exists in DB?"}
    C -- Yes --> D["Return alreadyInBattle + Redirect"]
    C -- No --> E["Push User to FIFO Queue"]
    E --> F{"Queue Length >= 2?"}
    F -- No --> G["Return queued=true, Wait for Opponent"]
    F -- Yes --> H["Pop 2 Users + Pick Random Problem"]
    H --> I["Create Battle in MongoDB (MATCHED)"]
    I --> J["Emit battle:matched to Both Users"]
    J --> K["Start 5s Server Countdown -> ACTIVE"]
```

---

## 10. 1v1 Battle Workflow

Managed by `services/battleLifecycleService.js`:
- **Lifecycle**: `WAITING` → `MATCHED` → `COUNTDOWN` (5s) → `ACTIVE` → `SUBMITTED` / `TIME_EXPIRED` → `COMPLETED` (or `CANCELLED`).
- **Timer Synchronization**: Server sets `startedAt` and `expiresAt = startedAt + duration * 1000`. Clients compute `serverOffset = serverTime - Date.now()` and count down locally against `expiresAt`. Manipulating the frontend clock cannot extend `expiresAt` because `submitBattleCode` validates `Date.now() <= expiresAt` on the server and a server `setTimeout` triggers `TIME_EXPIRED`.
- **Reconnection**: On page refresh, `GET /api/battles/active` and `GET /api/battles/:id` restore problem, timer, submission state, and violation count, and `battle:join` re-subscribes the socket.

```mermaid
sequenceDiagram
    participant P1 as Player 1
    participant API as Express Battle API
    participant LC as battleLifecycleService
    participant DB as MongoDB
    participant P2 as Player 2

    LC->>DB: status=COUNTDOWN (5s)
    LC->>DB: status=ACTIVE, startedAt, expiresAt
    P1->>API: POST /api/battles/:id/submit
    API->>DB: Save BattleSubmission (unique battleId+userId)
    API-->>P2: Socket battle:submission_update
    P2->>API: POST /api/battles/:id/submit
    API->>DB: Save BattleSubmission
    API->>LC: finalizeBattle(battleId, both_submitted)
    LC->>DB: status=COMPLETED, preliminary evaluation
    LC-->>P1: Socket battle:completed
    LC-->>P2: Socket battle:completed
```

---

## 11. Monaco Editor and Code Submission Workflow

**Monaco Editor** (`@monaco-editor/react`, integrated by **Priya Chauhan**) is embedded in `PracticePage.jsx` and `BattleArenaPage.jsx`. Unlike a standard `<textarea>`, Monaco provides IDE-grade syntax highlighting, bracket matching, auto-indentation, line numbers, and dark-theme (`vs-dark`) code editing.
- Selecting a language (`javascript`, `python`, `cpp`, `java`) updates `MONACO_LANGUAGE_MAP[language]` and loads `problem.starterCode[language]`.
- Clicking **Run** or **Submit** sends `{ problemId, language, sourceCode }` (plus optional `customInput` in battles) via Axios to `/api/practice/*` or `/api/battles/:id/*`.

```mermaid
flowchart LR
    Editor["Monaco Editor (Code + Language)"] -->|"Run / Submit"| Axios["Axios Service"]
    Axios -->|"POST /run or /submit"| Controller["Practice / Battle Controller"]
    Controller -->|"Load Test Cases"| Mongo[("MongoDB Problem")]
    Controller -->|"evaluate"| ExecSvc["executionService.js"]
    ExecSvc -->|"spawn env:{}"| Worker["executionWorker.js (Node VM)"]
    Worker -->|"JSON Results + Time + Mem"| Controller
    Controller -->|"Save Submission"| Mongo
    Controller -->|"JSON Response"| Console["Bottom Results & Console Panel"]
```

---

## 12. Code Execution Architecture

Handled by `services/executionService.js` and `services/executionWorker.js`:
- User code **never** executes inside the Express.js process.
- **JavaScript**: `executionService.js` spawns `node --max-old-space-size=128 executionWorker.js` with `env: {}` (stripping `JWT_SECRET`, `MONGO_URI`, `GROQ_API_KEY`). Inside the worker, `vm.runInContext` runs user code with no `require`, `fs`, `net`, `process`, or `child_process`, enforcing `problem.timeLimit` (ms) and capping console output at `8192` bytes.
- **Python**: Spawns `python` / `python3` in an isolated temp directory with `env: {}` and strict timeout.
- **C++ / Java**: Currently returns a clear `Compilation Error` message indicating a compiler container/worker is not configured on this host. Docker-based multi-language containers are **Planned**.

---

## 13. Test Case Evaluation

- Each `Problem` stores `visibleTestCases` and `hiddenTestCases` (`select: false` on public queries).
- **Run Code**: Evaluates `visibleTestCases` only (or `customInput` in Battle Arena) without persisting a submission.
- **Submit Code**: Evaluates both `visibleTestCases` and `hiddenTestCases`, deep-comparing actual vs. expected JSON outputs (`deepEqual`), classifying each run as `Accepted`, `Wrong Answer`, `Runtime Error`, `Time Limit Exceeded`, or `Compilation Error`, and masking hidden test inputs/outputs in the response.

---

## 14. Anti-Cheating Architecture

Implemented across `BattleArenaPage.jsx` (**Bhoomi Tiwari**), `config/socket.js` (**Bhoomi Tiwari**), `services/violationService.js`, and `models/BattleViolation.js`:
1. During `ACTIVE` or `SUBMITTED` battles, `BattleArenaPage.jsx` listens for `document.visibilitychange` (`document.hidden`) and `window.blur`.
2. Client debounces events (1500ms) and calls `POST /api/battles/:id/violation`.
3. Server (`violationService.js`) enforces a `1500ms` deduplication window per `battleId:userId` so simultaneous `blur` + `visibilitychange` events count as **1** strike, not 2.
4. Counts existing `BattleViolation` documents in MongoDB (frontend cannot reset or spoof counts).
5. **Three-Strike Rules**:
   - **Strike 1**: Emits `battle:violation` with `"Warning 1/3: Leaving the battle window is not allowed."`
   - **Strike 2**: Emits `battle:violation` with `"Warning 2/3: Another violation will terminate your battle."`
   - **Strike 3**: Marks participant `forfeited: true`, emits `battle:terminated`, calls `finalizeBattle(battleId, 'forfeit_violation')`, and declares the eligible opponent winner by forfeit.
6. *Important Note*: Browser tab switching is recorded as a suspicious activity indicator, **not** conclusive proof of cheating. Admins can review, confirm, or dismiss reports in `/admin/violations`.

```mermaid
flowchart TD
    A["1. Browser Tab Switch / Window Blur (visibilitychange / blur)"] --> B["2. Client Debounce & Violation Event Generation"]
    B --> C["3. POST /api/battles/:id/violation + Socket Channel"]
    C --> D{"4. Backend Validation: Active Battle & 1500ms Dedup?"}
    D -- Duplicate or Inactive --> E["Ignore Event"]
    D -- Valid --> F["5. Increment Server Count & Save BattleViolation in MongoDB"]
    F --> G{"Violation Count?"}
    G -- "1 or 2" --> H["6. Emit Socket battle:violation (Warning 1/3 or 2/3)"]
    G -- "3 (Limit Reached)" --> I["7. Set forfeited=true & Call finalizeBattle(forfeit_violation)"]
    I --> J["8. Store BattleResult + Scorecards + Emit battle:terminated"]
```

---

## 15. AI Interview Architecture

Implemented by **Arya Shukla** (`services/codeAnalysisService.js`, `services/aiInterviewService.js`, `services/llmProviderService.js`, `controllers/interviewController.js`) and UI by **Kirti** (`BattleInterviewPage.jsx`):
1. **Pre-Interview Code Analysis (`codeAnalysisService.js`)**: Runs deterministic static analysis (loop-nesting depth, data structure detection, recursion detection, uncertainty notes) and enriches with Groq LLM (`source: 'static+ai'`).
2. **Personalized Question Generation (`startOrResumeInterview`)**: Sends problem, test results, code analysis, and actual submitted code to Groq to generate 5 questions across categories (`Algorithm Understanding`, `Data Structure Understanding`, `Time Complexity`, `Space Complexity`, `Edge Cases and Logic`, `Optimization`, `Code-specific Cross Questions`).
3. **Answer Preservation & Rubric Evaluation (`submitAnswer`)**: Saves the user's typed or Web Speech API voice answer to `AIInterview.submittedAnswers` **before** calling Groq. Evaluates on a 0–10 rubric (`correct`, `partially_correct`, `vague`, `incorrect`, `no_understanding`). If Groq is unavailable (`503`), sets `status: 'awaiting_ai_retry'` so the user can retry via `/api/interviews/battle/:battleId/retry` without losing answers or inventing fake scores.

```mermaid
sequenceDiagram
    participant U as Candidate (BattleInterviewPage)
    participant API as interviewController.js
    participant CA as codeAnalysisService.js
    participant AI as aiInterviewService.js
    participant Groq as Groq LLM API
    participant DB as MongoDB

    U->>API: POST /api/interviews/battle/:id/start
    API->>CA: analyzeAndSaveSubmission()
    CA->>DB: Save CodeAnalysis
    API->>AI: startOrResumeInterview()
    AI->>Groq: Generate 5 code-specific questions
    Groq-->>AI: JSON questions
    AI->>DB: Save AIInterview (in_progress)
    AI-->>U: 5 Personalized Questions

    loop For each question
        U->>API: POST /answer { questionId, answerText, inputMode }
        API->>DB: Preserve answer BEFORE AI call
        API->>Groq: Evaluate against 0-10 rubric
        alt Groq Available
            Groq-->>API: { score, correctness, explanation, improvement }
            API->>DB: Save evaluation
        else Groq Unavailable (429/503)
            API->>DB: status=awaiting_ai_retry
            API-->>U: 503 (Answer preserved, Retry button shown)
        end
    end

    U->>API: POST /complete
    API->>DB: Compute 40-pt breakdown & trigger BattleResult
```

---

## 16. Final Score Calculation

Implemented in `config/scoringConfig.js` and `services/finalScoringService.js`:
- **Coding Performance (60 points)**:
  - Correctness & test cases: `35` pts (capped at ≤3 pts if `0` test cases passed)
  - Time complexity & efficiency: `10` pts
  - Space complexity: `5` pts
  - Code quality & approach: `10` pts
- **AI Interview (40 points)**:
  - Algorithm understanding: `10` pts
  - Data structure understanding: `8` pts
  - Time & space complexity understanding: `8` pts
  - Edge cases & logical reasoning: `8` pts
  - Explanation clarity: `6` pts
  - *Missing/incomplete interviews receive `0` points.*
- **Final Winner Declaration**: Compares total scores (100 pts), breaks ties by `passedTestCases`, handles forfeits separately, and creates `BattleResult` and per-user `Scorecard` documents.

---

## 17. ELO Rating Architecture

Implemented in `services/eloService.js`:
- Every user starts at **1000 ELO**.
- Standard chess formula:
  - `Expected = 1 / (1 + 10^((OpponentRating - PlayerRating) / 400))`
  - `NewRating = OldRating + K * (ActualScore - Expected)` (`ActualScore`: Win `1`, Draw `0.5`, Loss `0`; default `K = 32` from `PlatformSettings`).
- **Duplicate Prevention**: `BattleResult.ratingsApplied` atomic `findOneAndUpdate` + unique `{ userId, battleId }` index on `RatingHistory`.
- **Tiers**: Beginner (`<1000`), Intermediate (`1000–1299`), Advanced (`1300–1599`), Expert (`1600–1899`), Master (`1900+`).
- Practice mode never modifies ELO.

---

## 18. AI Code Reviewer Architecture

Implemented in `services/codeReviewService.js`, `controllers/codeReviewController.js`, and `CodeReviewPage.jsx`:
- Triggered from **Review My Code** after a Practice submission or from `/code-review`.
- Sends problem statement, constraints, source code, language, and actual test-case results to Groq.
- Enforces the primary evidence rule: `correctness` (out of 30) is capped at `Math.round((passedTestCases / totalTestCases) * 30)`.
- Saves `CodeReview` (100-pt breakdown across 6 categories) in MongoDB; supports re-running reviews and comparing two reviews without modifying user code.

---

## 19. Personal Skill Analysis Architecture

Implemented in `services/skillAnalysisService.js`, `controllers/skillController.js`, and `SkillAnalysisPage.jsx`:
- Aggregates real `PracticeSubmission`, `Battle`, `BattleSubmission`, and `AIInterview` records across **14 DSA topics**.
- Requires `attempted >= 2 || battlesPlayed >= 1` before identifying a topic as Strongest or Weakest.
- Generates personalized `SkillRecommendation` items ("YOUR IMPROVEMENT ROADMAP") referencing weak topics, coding-vs-interview gaps, and matching `Problem` documents from MongoDB, with completion toggling.

---

## 20. Admin Portal Architecture

Implemented in `controllers/adminController.js`, `routes/adminRoutes.js`, `AdminLayout.jsx`, and `pages/admin/*`:
- Separate `/admin/login` authenticating `role === 'admin'`.
- Protected by `protect` + `adminOnly` middleware.
- All administrative mutations (user suspension/reactivation, question CRUD/publish/archive, violation review, platform settings updates) are logged in `AdminAuditLog`.

---

## 21. Security Architecture

- **Passwords**: Hashed with `bcryptjs` (salt rounds 10), `select: false` on `User.password`.
- **Tokens**: JWT signed with `JWT_SECRET` (never exposed to frontend).
- **Execution Isolation**: Child process spawned with `env: {}` and `vm` sandbox without Node built-in modules.
- **Hidden Test Cases**: `hiddenTestCases` has `select: false` in `Problem.js` and is only loaded server-side during submission evaluation or admin editing.
- **Anti-Cheat & Score Integrity**: Violation counts, timers, test evaluations, interview scores, and ELO updates are computed strictly on the backend.

---

## 22. Deployment Architecture

```mermaid
flowchart TB
    Browser["Client Browser (HTTPS)"] -->|"Static SPA"| CDN["Frontend Host (Vercel / Netlify / Nginx)"]
    Browser <-->|"REST + WSS"| API["Node.js Backend Server (Render / Railway / VPS)"]
    API -->|"execFile / spawn env:{}"| Worker["Isolated Node Execution Worker"]
    API <-->|"TLS Connection"| Atlas[("MongoDB Atlas Cluster")]
    API <-->|"HTTPS + API Key"| GroqCloud["Groq LLM API"]
```

---

## 23. Team Responsibility Architecture

| Team Member | Responsibility | Key Work |
|---|---|---|
| **Arya Shukla** | AI Interview | AI integration, code-based questions, answer evaluation and interview scoring |
| **Priya Chauhan** | Database + Monaco Editor | MongoDB, Mongoose, schemas, models, code editor integration and editor configuration |
| **Kirti** | Frontend Development | React UI, pages, components, navigation and API integration |
| **Bhoomi Tiwari** | WebSocket + Anti-Cheating | Socket.IO, battle rooms, real-time synchronization, tab-switch monitoring and violation notifications |
| **Tanya** | Backend Development | Express APIs, authentication, code execution, backend validation and business logic |

```mermaid
flowchart LR
    Kirti["Kirti: React UI & Pages"] -->|"Embeds"| PriyaEditor["Priya Chauhan: Monaco Editor"]
    Kirti -->|"REST APIs"| Tanya["Tanya: Express Backend & Business Logic"]
    Kirti <-->|"Real-Time & Focus Events"| Bhoomi["Bhoomi Tiwari: Socket.IO & Anti-Cheat Monitor"]
    Bhoomi -->|"Validated Strikes & Rooms"| Tanya
    Tanya -->|"Mongoose Schemas"| PriyaDB["Priya Chauhan: MongoDB & Models"]
    Tanya -->|"Interview & Analysis"| Arya["Arya Shukla: AI Interview & LLM Scoring"]
    Arya -->|"Interview Scores"| Tanya
```
