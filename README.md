# CODE ARMADA – AI-Powered Coding Battle Arena

> **Outcode. Outthink. Command the Arena.**  
> A full-stack MERN competitive coding, real-time 1v1 battle, AI technical interview, and personalized DSA skill-analytics platform.

---

## 1. Project Overview

**CODE ARMADA** is a competitive programming and technical interview preparation platform built using the MERN stack (MongoDB, Express.js, React.js, Node.js), Socket.IO, Monaco Editor, and Groq LLM APIs. Unlike traditional coding platforms that only check whether a solution passes test cases, CODE ARMADA combines **real-time 1v1 coding battles**, **isolated code execution**, **tab-switch anti-cheating monitoring**, **AI-powered post-battle technical interviews**, **AI code reviews**, **chess-inspired ELO ratings**, **personalized skill roadmaps**, and a **role-based Admin Portal**.

### Abstract
Technical hiring and competitive coding assessments often suffer from a critical gap: automated judges verify output correctness but cannot verify whether a candidate truly understands the algorithm, data structures, time/space complexity, or edge cases of their submitted code. CODE ARMADA bridges this gap by pairing a real-time 1v1 coding battle arena with an AI-driven technical interview that reads each participant's actual submitted code, generates 5 tailored questions, evaluates spoken or typed responses against a structured rubric, and declares a combined winner (60% coding + 40% AI interview) alongside ELO rating updates and personalized learning roadmaps.

### Problem Statement
1. Traditional coding platforms focus only on static solo practice and binary pass/fail verdicts.
2. Evaluators cannot easily tell if a candidate copied a solution or genuinely understands its algorithmic tradeoffs.
3. Unproctored online coding rounds lack lightweight browser-level suspicious-activity monitoring.
4. Students lack unified analytics connecting their practice accuracy, battle performance, and conceptual interview gaps into an actionable study roadmap.

### Motivation & Objectives
- Build a realistic, timed 1v1 competitive environment with synchronized server timers.
- Execute untrusted user code safely outside the main Express.js server process.
- Conduct personalized AI technical interviews grounded in the user's actual source code.
- Provide transparent 100-point scorecards, ELO ratings, AI code reviews, and 14-topic skill roadmaps.
- Equip administrators with user management, question publishing, battle/violation monitoring, and configurable platform settings.

### Proposed Solution & Target Users
- **Target Users:** B.Tech/CS students preparing for placements, competitive programmers, technical interview candidates, and platform administrators/instructors.
- **How It Works:** Users register (starting at `1000` ELO), practice DSA problems in Monaco Editor, join random matchmaking or private invite-code 1v1 battles, defend their submitted code in a 5-question AI technical interview, receive a 100-point final scorecard + ELO update, review their code with the AI Code Reviewer, and follow their personalized Improvement Roadmap.

---

## 2. Existing Problem vs. Proposed System

| Challenge in Traditional Platforms | How CODE ARMADA Addresses It |
|---|---|
| Only evaluates test-case output | Combines **60-pt Coding Evaluation** + **40-pt AI Technical Interview** + **AI Code Review** |
| Hard to verify code understanding | `aiInterviewService.js` generates 5 code-specific questions referencing actual variable names, loops, and data structures |
| Solo static practice lacks pressure | Real-time 1v1 battles via **Socket.IO** (`matchmakingService.js`, `battleLifecycleService.js`) with server-authoritative timers |
| No tab-switch / focus monitoring | 3-strike `visibilitychange` / `window.blur` monitor with server deduplication and automatic forfeit on Strike 3 |
| Generic study lists | `skillAnalysisService.js` tracks 14 DSA topics from real DB records and builds a personalized **Improvement Roadmap** |

---

## 3. Complete Feature Explanation

| Feature | What & Why | Frontend Component | Backend Route / Service | DB Model | Responsible Member |
|---|---|---|---|---|---|
| **Auth & JWT** | Register, login, bcrypt hashing, JWT protection, suspended-user guard | `LoginPage.jsx`, `RegisterPage.jsx`, `AuthContext.jsx` | `POST /api/auth/register`, `/login`, `GET /me` (`authController.js`) | `User` | Tanya |
| **User Dashboard & Analytics** | Real KPIs, coding trend, rating progression, topic strengths | `DashboardPage.jsx`, `StatCard.jsx` | `GET /api/users/dashboard`, `/analytics` (`userController.js`) | `User`, `PracticeSubmission`, `RatingHistory` | Kirti / Tanya / Priya |
| **Question Bank** | 32 seeded DSA problems, search, difficulty & 13-topic filters | `QuestionBankPage.jsx`, `ProblemDetailPage.jsx` | `GET /api/problems`, `/api/problems/:id` (`problemController.js`) | `Problem` | Kirti / Tanya / Priya |
| **Practice Mode & Monaco** | IDE-grade editor (JS, Python, C++, Java), Run/Submit, history | `PracticePage.jsx` (`@monaco-editor/react`) | `POST /api/practice/run`, `/submit`, `GET /history` | `PracticeSubmission`, `Problem` | Priya (Monaco + DB) / Kirti / Tanya |
| **Isolated Code Execution** | Child process (`env: {}`, 128MB cap, `vm` timeout) outside Express | `BattleArenaPage.jsx`, `PracticePage.jsx` | `executionService.js`, `executionWorker.js` | `Problem` | Tanya |
| **1v1 Matchmaking & Private Rooms** | Random FIFO queue & invite-code private rooms | `BattleLobbyPage.jsx`, `BattleJoinRedirectPage.jsx` | `POST /api/battles/matchmaking/join`, `/private`, `/join/:inviteCode` | `Battle` | Tanya / Bhoomi |
| **Real-Time Battle & Sync Timer** | Live rooms, server `expiresAt` sync, reconnect, custom input | `BattleArenaPage.jsx`, `socketService.js` | `config/socket.js`, `battleLifecycleService.js` | `Battle`, `BattleSubmission` | Bhoomi / Tanya |
| **Anti-Cheating (3-Strike)** | Detects tab switch/blur, 1500ms server dedup, Strike 3 forfeit | `BattleArenaPage.jsx` | `POST /api/battles/:id/violation`, `violationService.js` | `BattleViolation`, `Battle` | Bhoomi / Tanya |
| **AI Technical Interview** | Static+AI code analysis, 5 custom questions, typed/voice, rubric grading | `BattleInterviewPage.jsx` | `/api/interviews/battle/:id/*`, `aiInterviewService.js`, `llmProviderService.js` | `AIInterview`, `CodeAnalysis` | Arya Shukla |
| **Final Scoring & Scorecard** | 60/40 scoring, tie-breaker, winner declaration, side-by-side report | `BattleResultPage.jsx`, `ScorecardPage.jsx` | `GET /api/battles/:id/scorecard`, `finalScoringService.js` | `BattleResult`, `Scorecard` | Tanya / Arya / Kirti |
| **ELO Rating & Leaderboard** | 1000 start, chess ELO (`K=32`), tiers, Global/Weekly/Monthly views | `LeaderboardPage.jsx`, `TierBadge.jsx` | `GET /api/leaderboard`, `eloService.js` | `User`, `RatingHistory` | Tanya / Priya |
| **AI Code Reviewer** | 100-pt review grounded in test results, compare & re-run reports | `CodeReviewPage.jsx` | `/api/code-reviews/*`, `codeReviewService.js` | `CodeReview` | Arya / Tanya / Kirti |
| **Skill Analysis & Roadmap** | 14-topic matrix, SVG radar chart, personalized weekly goals | `SkillAnalysisPage.jsx` | `/api/skills/*`, `skillAnalysisService.js` | `UserSkill`, `SkillRecommendation` | Tanya / Kirti / Priya |
| **Admin Portal** | Role-gated console for users, questions, battles, violations, settings | `AdminLayout.jsx`, `pages/admin/*` | `/api/admin/*`, `adminController.js` | `AdminAuditLog`, `PlatformSettings` | Tanya / Kirti |

> **Implemented vs. Planned Note:** Docker container sandboxing (`executionService.js` uses isolated Node child-process workers today) and SMTP email dispatch for `POST /api/auth/forgot-password` (currently prepares reset tokens in MongoDB) are **Planned** enhancements.

---

## 4. Team Members and Responsibilities

| Team Member | Responsibility | Key Work |
|---|---|---|
| **Arya Shukla** | AI Interview | AI integration, code-based questions, answer evaluation and interview scoring |
| **Priya Chauhan** | Database + Monaco Editor | MongoDB, Mongoose, schemas, models, code editor integration and editor configuration |
| **Kirti** | Frontend Development | React UI, pages, components, navigation and API integration |
| **Bhoomi Tiwari** | WebSocket + Anti-Cheating | Socket.IO, battle rooms, real-time synchronization, tab-switch monitoring and violation notifications |
| **Tanya** | Backend Development | Express APIs, authentication, code execution, backend validation and business logic |

### Detailed Role Breakdown & Collaboration
1. **Arya Shukla (AI Interview):** Owns `llmProviderService.js` (Groq LLM abstraction), `codeAnalysisService.js`, `aiInterviewService.js`, and `interviewController.js`. Submitted code + test performance + static complexity analysis are sent to Groq to generate 5 personalized questions. Candidate answers are persisted in MongoDB *before* calling Groq so API outages (`503 AI_SERVICE_UNAVAILABLE`) never lose answers. Scores map to the 40-point interview rubric and feed into `finalScoringService.js`.
2. **Priya Chauhan (Database Management + Monaco Editor Integration):**
   - *Database Management:* Owns `config/db.js` and the 16 Mongoose schemas/models (`User`, `Problem`, `PracticeSubmission`, `Battle`, `BattleSubmission`, `BattleViolation`, `CodeAnalysis`, `AIInterview`, `BattleResult`, `Scorecard`, `RatingHistory`, `CodeReview`, `UserSkill`, `SkillRecommendation`, `PlatformSettings`, `AdminAuditLog`), indexes (e.g., unique `{ battleId, userId }` on `BattleSubmission` and `Scorecard`, `{ userId, battleId }` on `RatingHistory`), and data validation.
   - *Monaco Editor Integration:* Integrates `@monaco-editor/react` into `PracticePage.jsx` and `BattleArenaPage.jsx`, configuring `vs-dark` theme, `JetBrains Mono` font, `MONACO_LANGUAGE_MAP` (`javascript`, `python`, `cpp`, `java`), starter code loading, and connecting editor state to backend Run/Submit APIs. *(Kirti owns the overall React application and page layouts; Priya specifically owns Monaco Editor integration and Database Management.)*
3. **Kirti (Frontend Development):** Owns the overall React 18 + Vite application, Tailwind CSS dark-charcoal/violet/cyan theme, routing (`App.jsx`), navigation (`Navbar.jsx`, `AdminLayout.jsx`), Axios API layer (`services/api.js`), auth state (`AuthContext.jsx`), and all user/admin pages (`LandingPage`, `DashboardPage`, `QuestionBankPage`, `PracticePage`, `BattleLobbyPage`, `BattleArenaPage`, `BattleInterviewPage`, `ScorecardPage`, `BattleHistoryPage`, `CodeReviewPage`, `SkillAnalysisPage`, `LeaderboardPage`, `ProfilePage`, `SettingsPage`, and `pages/admin/*`).
4. **Bhoomi Tiwari (WebSocket & Anti-Cheating):** Owns Socket.IO (`backend/config/socket.js`, `frontend/src/services/socketService.js`), battle rooms (`battle:<id>`, `user:<id>`), real-time event broadcasting (`battle:matched`, `battle:countdown`, `battle:started`, `battle:connection_update`, `battle:submission_update`, `battle:violation`, `battle:terminated`, `battle:completed`), and browser-side tab/focus monitoring (`visibilitychange` & `window.blur` in `BattleArenaPage.jsx`). Coordinates with **Tanya**'s `violationService.js` for server-side validation, 1500ms deduplication, and Strike-3 forfeit enforcement.
5. **Tanya (Backend Development):** Owns `server.js`, Express REST APIs, JWT auth & role middleware (`authMiddleware.js`), isolated code execution (`executionService.js`, `executionWorker.js`), matchmaking (`matchmakingService.js`), battle lifecycle (`battleLifecycleService.js`), authoritative violation enforcement (`violationService.js`), final 60/40 scoring (`finalScoringService.js`), ELO calculations (`eloService.js`), skill analytics (`skillAnalysisService.js`), and admin APIs (`adminController.js`).

---

## 5. Technology Stack & Project Structure

- **Frontend:** React 18, Vite 7, Tailwind CSS, React Router v6, `@monaco-editor/react`, Axios, `socket.io-client`, `lucide-react`
- **Backend:** Node.js, Express.js, Socket.IO, Mongoose, `bcryptjs`, `jsonwebtoken`, `helmet`, `cors`, `morgan`, `express-rate-limit`
- **Database:** MongoDB
- **AI Provider:** Groq API (`openai/gpt-oss-20b` / configurable via `GROQ_MODEL`)

```text
code-armada/
├── README.md
├── architecture.md
├── backend/
│   ├── server.js
│   ├── .env.example
│   ├── config/          # db.js, socket.js, scoringConfig.js
│   ├── controllers/     # auth, user, problem, practice, battle, interview, codeReview, skill, leaderboard, admin
│   ├── middleware/      # authMiddleware.js, errorMiddleware.js
│   ├── models/          # 16 Mongoose schemas
│   ├── routes/          # 10 Express route modules
│   ├── seeds/           # seedProblems.js (32 DSA problems), seedAdmin.js
│   ├── services/        # executionWorker.js, matchmaking, lifecycle, violation, evaluation, elo, aiInterview, codeReview, skillAnalysis
│   └── utils/           # ApiError.js, asyncHandler.js
└── frontend/
    ├── .env.example
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── components/  # Navbar, ProtectedRoute, AdminRoute, StatCard, TierBadge, DifficultyBadge, StatusBadge
        ├── context/     # AuthContext.jsx
        ├── hooks/       # useAuth.js
        ├── layouts/     # MainLayout.jsx, AdminLayout.jsx
        ├── pages/       # User pages + pages/admin/*
        ├── services/    # Axios API clients & socketService.js
        └── utils/       # formatters.js
```

---

## 6. Screenshots (Placeholders)

> Add captured screenshots to `docs/screenshots/` for your final project report:
> - `[Placeholder: Landing Page & Hero Terminal]`
> - `[Placeholder: 1v1 Battle Arena (4-Panel Monaco + Server Timer + Anti-Cheat)]`
> - `[Placeholder: AI Technical Interview & Code Analysis]`
> - `[Placeholder: Final 100-Point Scorecard & ELO Update]`
> - `[Placeholder: Personal Skill Analysis & Improvement Roadmap]`
> - `[Placeholder: Admin Portal Dashboard & Violation Monitor]`

---

## 7. Installation, Configuration & Running the Project

### Prerequisites
- **Node.js** v18+ (verified on v22.20.0)
- **MongoDB** v7+ / v8+ running locally on `127.0.0.1:27017` (or MongoDB Atlas URI)
- **Groq API Key** (free tier from Groq Console) for AI Interview & AI Code Reviewer

### 1. Backend Setup
```bash
cd code-armada/backend
cp .env.example .env
npm install
```

Configure `backend/.env` (never commit real secrets):
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/code-armada
JWT_SECRET=replace_with_a_strong_random_secret_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
LLM_PROVIDER=groq
GROQ_API_KEY=your_groq_api_key_here
GROQ_MODEL=openai/gpt-oss-20b
```

Seed the 32 DSA problems and the initial Admin account:
```bash
npm run seed
npm run seed:admin
```

Start the backend server:
```bash
npm run dev
```

### 2. Frontend Setup
```bash
cd code-armada/frontend
cp .env.example .env
npm install
npm run dev
```

`frontend/.env`:
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

- **User Portal:** `http://localhost:5173`
- **Admin Portal:** `http://localhost:5173/admin/login`

---

## 8. API & Socket.IO Overview

### REST Endpoints
- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/forgot-password`, `GET /api/auth/me`
- **Users:** `GET /api/users/profile`, `PUT /api/users/profile`, `PUT /api/users/password`, `GET /api/users/dashboard`, `GET /api/users/analytics`
- **Problems & Practice:** `GET /api/problems`, `GET /api/problems/:id`, `POST /api/practice/run`, `POST /api/practice/submit`, `GET /api/practice/history`
- **Battles:** `POST /api/battles/matchmaking/join`, `POST /api/battles/matchmaking/leave`, `GET /api/battles/matchmaking/status`, `POST /api/battles/private`, `POST /api/battles/join/:inviteCode`, `GET /api/battles/active`, `GET /api/battles/history`, `GET /api/battles/:id`, `GET /api/battles/:id/scorecard`, `POST /api/battles/:id/cancel`, `POST /api/battles/:id/run`, `POST /api/battles/:id/submit`, `POST /api/battles/:id/violation`
- **AI Interview:** `POST /api/interviews/battle/:battleId/start`, `GET /api/interviews/battle/:battleId`, `POST /api/interviews/battle/:battleId/answer`, `POST /api/interviews/battle/:battleId/retry`, `POST /api/interviews/battle/:battleId/complete`
- **AI Code Review & Skills:** `POST /api/code-reviews`, `GET /api/code-reviews`, `GET /api/code-reviews/:id`, `POST /api/code-reviews/:id/rerun`, `GET /api/skills/analysis`, `POST /api/skills/roadmap/refresh`, `PATCH /api/skills/roadmap/:id`
- **Leaderboard:** `GET /api/leaderboard?period=global|weekly|monthly`
- **Admin (`/api/admin/*`):** `POST /login`, `GET /dashboard`, `GET/PATCH /users`, `GET/POST/PUT/PATCH/DELETE /questions`, `GET /battles`, `GET /submissions`, `GET/PATCH /violations`, `GET /interviews`, `GET /audit-logs`, `GET/PUT /settings`

### Socket.IO Events
- **Client → Server:** `battle:join`, `battle:leave_room`, `battle:ping`
- **Server → Client:** `battle:matched`, `battle:countdown`, `battle:started`, `battle:connection_update`, `battle:submission_update`, `battle:violation`, `battle:terminated`, `battle:completed`, `battle:time_expired`

---

## 9. Anti-Cheating, Security & Future Enhancements

- **Anti-Cheating:** Uses browser `visibilitychange` and `window.blur` events during active battles, debounced and deduplicated (`1500ms`) on the backend (`violationService.js`). Strikes 1 and 2 issue warnings; Strike 3 forfeits the battle. *Tab switching is treated as a suspicious-activity indicator for review, not conclusive proof of cheating.*
- **Security:** `bcryptjs` password hashing, JWT authentication, `adminOnly` role checks, suspended-account blocking, `select: false` on `hiddenTestCases`, and `env: {}` child-process isolation for user code execution.
- **Future Enhancements:** Docker container sandboxing for C++ and Java compilers, SMTP email delivery for password resets, and WebRTC audio/video proctoring.

---

## 10. Viva Preparation (50+ Questions & Answers)

### A. Project Questions
1. **What is CODE ARMADA?** It is a full-stack MERN competitive coding platform combining 1v1 real-time coding battles, isolated code execution, anti-cheat monitoring, AI technical interviews, ELO ratings, and personalized skill roadmaps.
2. **What problem does it solve?** Traditional judges only check output correctness. CODE ARMADA verifies whether a developer actually understands their submitted code via a personalized AI interview.
3. **What makes it different from LeetCode/HackerRank?** It combines real-time 1v1 battles, a 3-strike anti-cheat monitor, a code-aware AI interviewer, and a 60/40 combined scorecard.
4. **Explain the complete project workflow.** Register (1000 ELO) → Practice or Join 1v1 Battle → Solve in Monaco Editor → Execute in isolated worker → Complete 5-question AI Interview → View 100-pt Scorecard & ELO change → Review Skill Roadmap.
5. **What are its main modules?** Auth & User Management, Question Bank & Practice Mode, Real-Time 1v1 Battle Arena, Isolated Code Execution, Anti-Cheating Monitor, AI Interview & Code Reviewer, ELO Rating & Leaderboard, Personal Skill Analysis, and Admin Portal.
6. **How is the final score weighted?** 60 points for Coding Performance (35 correctness, 10 time, 5 space, 10 quality) + 40 points for AI Interview (10 algorithm, 8 data structures, 8 complexity, 8 edge cases, 6 clarity).

### B. Database Questions (Priya Chauhan)
7. **What is MongoDB?** A NoSQL document-oriented database that stores data as flexible JSON-like BSON documents.
8. **What is Mongoose?** An ODM (Object Data Modeling) library for Node.js and MongoDB that provides schemas, validation, middleware hooks, and query building.
9. **What is a Schema vs. a Model?** A Schema defines the structure, types, and validation rules of documents; a Model is the compiled constructor used to query and manipulate a MongoDB collection.
10. **What is indexing and where did you use it?** Indexing speeds up queries using B-tree data structures. We added unique compound indexes `{ battleId: 1, userId: 1 }` on `BattleSubmission` and `Scorecard` to prevent duplicate submissions/scorecards, `{ userId: 1, battleId: 1 }` on `RatingHistory`, and `{ rating: -1, wins: -1 }` on `User`.
11. **How are collections related in CODE ARMADA?** Using `mongoose.Schema.Types.ObjectId` references (`ref: 'User'`, `'Problem'`, `'Battle'`, `'AIInterview'`) populated via `.populate()`.
12. **How do you hide hidden test cases from users?** By setting `select: false` on `hiddenTestCases` in `Problem.js`, so public APIs never return them unless explicitly selected during server-side grading or admin editing.

### C. Monaco Editor Questions (Priya Chauhan)
13. **What is Monaco Editor?** The open-source browser-based code editor that powers VS Code, integrated via `@monaco-editor/react`.
14. **Why use Monaco instead of a normal `<textarea>`?** It provides syntax highlighting, auto-indentation, bracket matching, line numbers, code folding, and professional dark theming.
15. **What is syntax highlighting?** Coloring keywords, strings, comments, and identifiers based on language grammar rules to improve readability.
16. **How are multiple programming languages supported?** `MONACO_LANGUAGE_MAP` maps `javascript`, `python`, `cpp`, and `java` to Monaco's language modes and loads language-specific `starterCode` from MongoDB.
17. **How does code reach the backend?** Editor state updates React's `code` state via `onChange`, and Axios sends `{ problemId, language, sourceCode }` to `/api/practice/submit` or `/api/battles/:id/submit`.

### D. WebSocket & Real-Time Questions (Bhoomi Tiwari)
18. **What is WebSocket?** A persistent, full-duplex TCP communication protocol allowing both client and server to push messages anytime after an initial HTTP handshake.
19. **Difference between HTTP and WebSocket?** HTTP is stateless request–response initiated by the client; WebSocket is stateful, persistent, and bidirectional with low overhead.
20. **What is Socket.IO?** A JavaScript library built on top of WebSockets adding rooms, automatic reconnection, acknowledgments, and HTTP long-polling fallback.
21. **Why is real-time communication needed in 1v1 battles?** Both players need instant match notifications, synchronized countdowns, live opponent connection status, and instant submission/termination updates without polling.
22. **What are Socket.IO rooms?** Logical channels (`battle:<battleId>` and `user:<userId>`) used to broadcast events only to authorized participants.
23. **How is the battle timer synchronized?** The server stores authoritative `startedAt` and `expiresAt` timestamps. Clients compute `serverOffset = serverTime - Date.now()` and never control expiration.
24. **How are disconnections and reconnections handled?** Socket.IO `disconnect` updates `connected: false` in MongoDB and notifies the opponent; on refresh, `GET /api/battles/active` and `battle:join` restore the active battle state.

### E. Anti-Cheating Questions (Bhoomi Tiwari & Tanya)
25. **What is tab-switch detection?** Detecting when a participant switches browser tabs or minimizes/defocuses the battle window.
26. **Which browser APIs detect tab switches?** The **Page Visibility API** (`document.visibilitychange` + `document.hidden`) and `window.blur`.
27. **What happens when a user changes tabs during a battle?** `BattleArenaPage.jsx` reports the event to `POST /api/battles/:id/violation`, which validates and persists a `BattleViolation` record.
28. **How are duplicate events prevented?** Both client and server (`violationService.js`) apply a `1500ms` deduplication window per `battleId:userId` so simultaneous `blur` + `visibilitychange` count as 1 strike.
29. **How does the three-warning mechanism work?** Strike 1 shows `"Warning 1/3: Leaving the battle window is not allowed."`; Strike 2 shows `"Warning 2/3: Another violation will terminate your battle."`; Strike 3 forfeits the battle and declares the eligible opponent winner.
30. **Why must violation counts be validated on the server?** Because frontend state/localStorage can be edited via browser DevTools. The server counts `BattleViolation` documents in MongoDB.
31. **Does tab switching conclusively prove cheating?** No. Accidental notifications or OS popups can trigger blur/visibility events; therefore, CODE ARMADA records them as suspicious indicators for admin review.

### F. Backend & Execution Questions (Tanya)
32. **What is Node.js?** An asynchronous, event-driven JavaScript runtime built on Chrome's V8 engine.
33. **What is Express.js?** A minimal, flexible Node.js web framework for building REST APIs and middleware pipelines.
34. **What is a REST API?** An architectural style using HTTP methods (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) and stateless JSON endpoints to operate on resources.
35. **What is JWT?** JSON Web Token—a signed, compact token (`header.payload.signature`) used for stateless authentication.
36. **How is user code executed safely?** `executionService.js` spawns a separate child process (`executionWorker.js`) with `env: {}` (no secrets), `--max-old-space-size=128`, and a `vm` context timeout—never running user code inside Express.js.
37. **How are infinite loops stopped?** `vm.runInContext(..., { timeout: timeLimit })` and a parent `SIGKILL` timer terminate infinite loops with `Time Limit Exceeded`.
38. **How are test cases evaluated?** Expected and actual outputs are parsed from JSON and compared via recursive `deepEqual` in `executionWorker.js`.

### G. AI Interview & Code Review Questions (Arya Shukla)
39. **How does the AI generate personalized questions?** `aiInterviewService.js` sends the problem, test results, static `CodeAnalysis`, and the user's actual submitted code to Groq, instructing it to reference real variable names, loops, and conditions.
40. **How does the AI analyze submitted code?** `codeAnalysisService.js` combines deterministic AST/pattern heuristics (loop nesting depth, data structures) with Groq semantic analysis.
41. **How are interview answers evaluated?** Each answer is graded by Groq on a fixed 0–10 rubric (`correct`, `partially_correct`, `vague`, `incorrect`, `no_understanding`), explicitly penalizing answers that merely repeat the problem statement.
42. **What happens if the Groq API fails or hits rate limits?** The user's answer is saved in MongoDB *before* the AI call; on `503 AI_SERVICE_UNAVAILABLE`, status becomes `awaiting_ai_retry` so the user can retry without losing work or inventing fake scores.
43. **How does the AI Code Reviewer work?** `codeReviewService.js` evaluates code out of 100 across 6 categories and caps `correctness` (out of 30) proportionally to actual passed test cases.

### H. Security, ELO & Analytics Questions
44. **What is ELO rating?** A zero-sum skill rating system from chess where gaining/losing points depends on the expected win probability against your opponent's rating.
45. **State the ELO formula used.** $E = \frac{1}{1 + 10^{(R_{opp} - R_{player})/400}}$ and $R_{new} = R_{old} + K \times (S_{actual} - E)$ with $K=32$ by default.
46. **How are duplicate ELO updates prevented?** An atomic `BattleResult.findOneAndUpdate({ ratingsApplied: false }, { $set: { ratingsApplied: true } })` lock plus a unique `{ userId, battleId }` index on `RatingHistory`.
47. **Does Practice Mode affect ELO?** No, only finalized rated 1v1 battles update ELO.
48. **How does Personal Skill Analysis avoid jumping to conclusions?** `skillAnalysisService.js` marks topics as `sufficientData` only when `attempted >= 2 || battlesPlayed >= 1` before ranking strongest/weakest topics.
49. **How is the Admin Portal secured?** Separate `/admin/login` checking `role === 'admin'`, plus `protect` and `adminOnly` middleware on all `/api/admin/*` routes and `AdminAuditLog` tracking.
50. **How are passwords stored?** Hashed with `bcryptjs` (10 salt rounds) before saving in `User.js`; never stored or returned in plaintext.

### Viva Preparation Guide by Team Member
- **Arya Shukla:** Explain `llmProviderService.js`, static+AI `codeAnalysisService.js`, 5-question generation, 0–10 rubric grading, answer preservation on 503, and `codeReviewService.js`.
- **Priya Chauhan:** Explain MongoDB/Mongoose schemas, indexes (`BattleSubmission`, `Scorecard`, `RatingHistory`), `hiddenTestCases` protection, and Monaco Editor configuration (`PracticePage.jsx`, `BattleArenaPage.jsx`).
- **Kirti:** Explain React Router SPA architecture, `AuthContext.jsx`, Axios interceptors (`api.js`), responsive dark-theme UI, Dashboard charts, Skill Analysis, and Admin Console pages.
- **Bhoomi Tiwari:** Explain WebSocket vs. HTTP, Socket.IO room authorization (`config/socket.js`), `battle:*` events, timer offset sync, `visibilitychange`/`window.blur` monitoring, and 3-strike communication.
- **Tanya:** Explain Express REST architecture, JWT & `adminOnly` middleware, `executionWorker.js` (`env: {}` isolation), `matchmakingService.js`, `violationService.js` deduplication, `finalScoringService.js`, and `eloService.js`.

---

## 11. Individual Contribution and Code Verification

> **Repository Verification Note:** Git commit history is unavailable in this workspace (`.git` is not initialized), so individual commit ownership could not be independently verified from Git logs. The mapping below connects each member's assigned responsibility to the verified files currently present in the repository:

- **Arya Shukla (AI Interview):** `backend/services/llmProviderService.js`, `backend/services/codeAnalysisService.js`, `backend/services/aiInterviewService.js`, `backend/services/codeReviewService.js`, `backend/controllers/interviewController.js`, `backend/routes/interviewRoutes.js`.
- **Priya Chauhan (Database + Monaco Editor):** All 16 models in `backend/models/`, `backend/config/db.js`, `backend/seeds/`, and Monaco Editor integration (`@monaco-editor/react`) in `frontend/src/pages/PracticePage.jsx` and `frontend/src/pages/BattleArenaPage.jsx`.
- **Kirti (Frontend Development):** `frontend/src/App.jsx`, `frontend/src/layouts/`, `frontend/src/components/`, `frontend/src/context/AuthContext.jsx`, `frontend/src/services/api.js`, and all pages in `frontend/src/pages/` & `frontend/src/pages/admin/`.
- **Bhoomi Tiwari (WebSocket + Anti-Cheating):** `backend/config/socket.js`, `frontend/src/services/socketService.js`, real-time socket handlers and `visibilitychange` / `window.blur` monitoring in `frontend/src/pages/BattleArenaPage.jsx`.
- **Tanya (Backend Development):** `backend/server.js`, `backend/middleware/`, `backend/services/executionService.js`, `backend/services/executionWorker.js`, `backend/services/matchmakingService.js`, `backend/services/battleLifecycleService.js`, `backend/services/violationService.js`, `backend/services/finalScoringService.js`, `backend/services/eloService.js`, `backend/services/skillAnalysisService.js`, and REST controllers/routes in `backend/controllers/` & `backend/routes/`.

---

## 12. Conclusion

**CODE ARMADA** successfully integrates competitive real-time coding, isolated execution, anti-cheating monitoring, AI-powered technical interviews, chess-inspired ELO ratings, personalized skill roadmaps, and a full Admin Portal into a cohesive MERN application ready for demonstration and B.Tech CSE major project evaluation.
