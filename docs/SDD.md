# Software Design Document (SDD)

**Team name:** G4 (SENG383-SECTION1-G4)  
**Version:** ☐ First version (Week 6) ☒ Final (Week 10)  
**Last updated:** 2026-12-06

---

## 1. Architecture Overview

Our system is a client–server web application. The React frontend shows the screens and sends requests to our REST API. The Express backend checks the user's token and permissions, works with the SQLite database, and calls the AI service when a summary is requested. The frontend never talks to the database or the AI service directly.

```mermaid
flowchart LR
    User --> Frontend["React frontend"]
    Frontend -- "REST API + JWT" --> Backend["Express backend"]
    Backend --> DB[(SQLite)]
    Backend --> Files["uploads folder"]
    Backend --> AI["AI module (mock or Gemini)"]
```

In the backend, each request goes through the same steps: the route, a middleware that checks the JWT, a middleware that checks the role and the link to the child, and then the controller and service. This way the access check is in one place and is not forgotten in any screen.

### Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React (Vite 7), React Router 7 |
| Backend | Node.js, Express, jsonwebtoken, bcrypt, multer |
| Database | SQLite, synthetic data from a seed script |
| AI | Gemini API, through one backend module with a mock mode |
| Testing | Jest + Supertest, Vitest, Playwright |
| CI | GitHub Actions |

The JWT secret and the AI key are kept in `server/.env`, which is not pushed to GitHub. Tests and CI always run with `AI_MODE=mock`.

---

## 2. Module Design

| Module | Main components | Implements requirements |
|---|---|---|
| M1 | Backend: auth routes (`login`, `me`), login service (bcrypt, JWT), `authenticate` and `requireRole` middleware; admin overview and user list. Frontend: login page, role-based routing, admin home. | FR-M1-01 … FR-M1-07 |
| M2 | Backend: link routes and service, `canAccessChild` middleware, add-child route. Frontend: linked specialists page, specialist's children list, add child form. | FR-M2-01 … FR-M2-07 |
| M3 | Backend: event routes and service (filter by ISO week or by month). Frontend: weekly schedule view, monthly calendar (`CalendarPanel.jsx`), add event form. | FR-M3-01 … FR-M3-04 |
| M4 | Backend: task routes and service (complete and undo). Frontend: assign task form, assigned tasks list, child's task page. | FR-M4-01 … FR-M4-05 |
| M5 | Backend: entry routes and service (one entry per specialist, child and ISO week; sets `is_edited` on update). Frontend: weekly evaluations page (`WeeklyEvaluations.jsx`) with "edited" label. | FR-M5-01 … FR-M5-06 |
| M6 | Backend: document routes, multer upload (PDF, PNG, JPEG checked by content; at most 5 MB), bytes stored in SQLite, view and download. Frontend: documents panel. | FR-M6-01 … FR-M6-05 |
| M7 | Backend: statistics service (completion rate, total and by area). Frontend: weekly statistics view. | FR-M7-01 … FR-M7-03 |
| M8 | Backend: AI module (`server/src/ai.js`) with a parent prompt, a specialist prompt, a mock provider and a Gemini provider; summary service that selects allowed records, saves the summary with source snapshots, and stores feedback. Frontend: summary card with "AI-generated" label, source links and helpful/incorrect buttons. | FR-M8-01 … FR-M8-11 |

**Access rules**

- **Parent:** only their own child.
- **Specialist:** only linked children. The link is checked in the database on every request, so after unlinking the specialist gets 403 even if their token is still valid.
- **Child:** only their own tasks and events. Entries, documents, statistics and summaries return 403.

The AI only receives records the reader is allowed to see. The prompts tell the model to use only the given records and not to diagnose, suggest treatment or make decisions.

**AI boundary (M8)**

- `AI_MODE=mock` (default, used in tests and CI) returns a fixed summary built from the week's statistics and performs no network call.
- `AI_MODE=gemini` sends one `generateContent` request to the Gemini API with the key in `GEMINI_API_KEY` and the model in `GEMINI_MODEL` (default `gemini-flash-latest`). The prompt holds the role's instructions, the week's statistics and only the needed fields of the week's tasks, entries and events; ids, password hashes and files are never sent.
- If the selected week has no records, no request is made and a fixed "no records" text is saved.
- A missing key or an unknown mode returns 503; a network error, a non-2xx answer or an empty answer returns 502. The server never falls back to mock silently.

---

## 3. Data Model

```mermaid
erDiagram
    USERS ||--o{ CHILDREN : "parent of"
    USERS |o--o| CHILDREN : "child login"
    CHILDREN ||--o{ SPECIALIST_LINKS : has
    USERS ||--o{ SPECIALIST_LINKS : "linked as"
    CHILDREN ||--o{ EVENTS : has
    CHILDREN ||--o{ TASKS : has
    CHILDREN ||--o{ ENTRIES : has
    CHILDREN ||--o{ DOCUMENTS : has
    CHILDREN ||--o{ AI_SUMMARIES : has
    AI_SUMMARIES ||--o{ AI_SUMMARY_SOURCES : "based on"

    USERS {
        int id PK
        string name
        string email
        string password_hash
        string role
        string specialist_type
    }
    CHILDREN {
        int id PK
        int parent_id FK
        int user_id FK
        string name
    }
    SPECIALIST_LINKS {
        int id PK
        int child_id FK
        int specialist_id FK
        string specialist_type
    }
    EVENTS {
        int id PK
        int child_id FK
        int created_by FK
        string title
        datetime starts_at
        datetime ends_at
    }
    TASKS {
        int id PK
        int child_id FK
        int assigned_by FK
        string title
        string description
        string area
        date due_date
        string status
    }
    ENTRIES {
        int id PK
        int child_id FK
        int specialist_id FK
        date entry_date
        string content
        boolean is_edited
    }
    DOCUMENTS {
        int id PK
        int child_id FK
        int uploaded_by FK
        string file_name
        string file_type
        datetime uploaded_at
    }
    AI_SUMMARIES {
        int id PK
        int child_id FK
        string reader_role
        date week_start
        string content
    }
    AI_SUMMARY_SOURCES {
        int id PK
        int summary_id FK
        string source_type
        int source_id
    }
```

`role` is parent, specialist or child. `status` is open or done. A week starts on Monday.

Child creation accepts first name, last name, email and password and stores their normalized combined
value in the existing `children.name` column. `parent_id` comes from the session;
`user_id` references a new child-role user created in the same transaction. Email is normalized and unique across all accounts; passwords are bcrypt hashes (8 characters minimum, 72 UTF-8 bytes maximum).

Weekly evaluations reuse the planned `ENTRIES` entity. `entry_date` is the Monday
of the chosen ISO week-year, with a unique constraint on `(child_id, specialist_id,
entry_date)`. The author may edit only while still linked to the child. The API
sets `is_edited` on update and also records creation/update timestamps. GET filters
with an inclusive Monday and exclusive next Monday, including cross-year weeks.
Human specialist evaluations are separate from the planned M8 AI summary.

---

## 4. API / Interfaces

All endpoints except login need a JWT in the `Authorization` header.

| Method | Endpoint | Description | Module |
|---|---|---|---|
| POST | `/api/auth/login` | Log in, returns JWT and role | M1 |
| GET | `/api/auth/me` | Profile of the logged-in user | M1 |
| GET | `/api/admin/overview` | Admin: database status and record counts | M1 |
| GET | `/api/admin/users` | Admin: user list without password hashes | M1 |
| GET | `/api/children` | Children the user can see | M1, M2 |
| POST | `/api/children` | Parent creates a profile and login with `{ firstName, lastName, email, password }` | M2 extension |
| GET | `/api/children/:id/specialists` | List linked specialists | M2 |
| POST | `/api/children/:id/specialists` | Link a specialist by email | M2 |
| DELETE | `/api/children/:id/specialists/:specialistId` | Unlink a specialist | M2 |
| GET | `/api/children/:id/events?year=2026&week=47` | Events of a week | M3 |
| GET | `/api/children/:id/events?year=2026&month=12` | Events of a month (calendar) | M3 |
| POST | `/api/children/:id/events` | Add an event | M3 |
| GET | `/api/children/:id/tasks` | Tasks of the child | M4 |
| POST | `/api/children/:id/tasks` | Assign a task | M4 |
| PATCH | `/api/tasks/:taskId/complete` | Child marks a task as done | M4 |
| PATCH | `/api/tasks/:taskId/undo` | Child returns a task to open | M4 |
| GET | `/api/tasks/assigned-by-me` | Tasks I assigned, with status | M4 |
| GET | `/api/children/:id/entries?year=2026&week=46` | Week range and entries, parent or linked specialist | M5 |
| POST | `/api/children/:id/entries` | Specialist adds `{ year, week, content }` | M5 |
| PUT | `/api/entries/:entryId` | Edit an entry (marked as edited) | M5 |
| GET | `/api/children/:id/documents` | List documents | M6 |
| POST | `/api/children/:id/documents` | Upload a document | M6 |
| GET | `/api/documents/:docId/download` | Download a document | M6 |
| GET | `/api/documents/:docId/view` | View a document in the browser | M6 |
| GET | `/api/children/:id/stats?year=2026&week=47` | Weekly completion rate | M7 |
| POST | `/api/children/:id/summary` | Create the weekly AI summary `{ year, week }` | M8 |
| GET | `/api/children/:id/summary?year=2026&week=47` | Latest own summary of the week | M8 |
| GET | `/api/children/:id/summaries/:summaryId/sources/:sourceId` | Source record snapshot of a summary | M8 |
| POST | `/api/children/:id/summaries/:summaryId/feedback` | Mark a summary `helpful` or `incorrect` | M8 |

Errors: 400 for invalid input, 401 for a missing or wrong token, 403 for no permission, 404 if not found, 502 if the AI provider fails, 503 if the AI provider is not configured.

---

## 5. Critical Flows

### Flow 1: Parent links a specialist; unlinked specialist is blocked

```mermaid
sequenceDiagram
    actor Parent
    actor Specialist
    participant Frontend
    participant Backend
    participant DB as Database

    Parent->>Frontend: Enter specialist email
    Frontend->>Backend: POST /children/1/specialists
    Backend->>DB: Find specialist, save link
    Backend-->>Frontend: 201 Created
    Parent->>Frontend: Unlink specialist
    Frontend->>Backend: DELETE /children/1/specialists/7
    Backend->>DB: Delete link
    Specialist->>Frontend: Open child's tasks
    Frontend->>Backend: GET /children/1/tasks
    Backend->>DB: Is the specialist linked?
    DB-->>Backend: No
    Backend-->>Frontend: 403 Forbidden
```

### Flow 2: Specialist assigns a task, child completes it

```mermaid
sequenceDiagram
    actor Specialist
    actor Child
    participant Frontend
    participant Backend
    participant DB as Database

    Specialist->>Frontend: Fill task form
    Frontend->>Backend: POST /children/1/tasks
    Backend->>DB: Check link, save task (open)
    Backend-->>Frontend: 201 Created
    Child->>Frontend: Mark task as done
    Frontend->>Backend: PATCH /tasks/12/complete
    Backend->>DB: Update status to done
    Specialist->>Frontend: Open assigned tasks
    Frontend->>Backend: GET /tasks/assigned-by-me
    Backend-->>Frontend: Task 12 is done
```

### Flow 3: Parent views the weekly AI summary

```mermaid
sequenceDiagram
    actor Parent
    participant Frontend
    participant Backend
    participant DB as Database
    participant AI as AI module

    Parent->>Frontend: Click "Get summary"
    Frontend->>Backend: POST /children/1/summary
    Backend->>DB: Get the week's allowed records
    Backend->>AI: Summarize for parent (mock or Gemini)
    AI-->>Backend: Summary text (or 502/503 error)
    Backend->>DB: Save summary and sources
    Backend-->>Frontend: Summary, "AI-generated" label, sources
```

---

## 6. User Interface

Low-fidelity wireframes of the main screens. They show only the required functionality (M1–M8); the final look may change during development.

| Screen | Image | Module |
|---|---|---|
| Login | [wireframe-login.png](img/wireframe-login.png) | M1 |
| Parent dashboard (schedule, tasks, entries, statistics, AI summary) | [wireframe-parent-dashboard.png](img/wireframe-parent-dashboard.png) | M3, M4, M5, M7, M8 |
| Linked specialists | [wireframe-linked-specialists.png](img/wireframe-linked-specialists.png) | M2 |
| Documents | [wireframe-documents.png](img/wireframe-documents.png) | M6 |
| Specialist: child profile and new entry | [wireframe-specialist-child-profile.png](img/wireframe-specialist-child-profile.png) | M2, M4, M5, M6, M8 |
| Child: my tasks | [wireframe-child-tasks.png](img/wireframe-child-tasks.png) | M1, M3, M4 |

### Login
![Login](img/wireframe-login.png)

### Parent dashboard
![Parent dashboard](img/wireframe-parent-dashboard.png)

### Linked specialists
![Linked specialists](img/wireframe-linked-specialists.png)

### Documents
![Documents](img/wireframe-documents.png)

### Specialist: child profile and new entry
![Specialist child profile](img/wireframe-specialist-child-profile.png)

### Child: my tasks
![Child tasks](img/wireframe-child-tasks.png)

---

## 7. Change Log

| Date | Change | By |
|---|---|---|
| 2026-11-01 | First version | Selin Nur Seviş |
| 2026-11-07 | Added wireframes of the main screens (Section 6) | Selin Nur Seviş |
| 2026-11-15 | Implementation update: admin role, data model changes, calendar, task undo, document storage (sections below) | Göktuğ Eskigöçmen |
| 2026-12-06 | Final version: module table aligned with the code (M1–M8), AI boundary with the Gemini provider, new API endpoints (`auth/me`, admin, month events, task undo, document view, summary GET/sources/feedback), 502/503 errors | Selin Nur Seviş |


## Implementation update 15 November 2026

M3/M4/M6/M7 are now connected to the React workspaces. The open skeleton task
endpoint was removed. All child resources go through authenticate and
canAccessChild. The stand-alone task completion, evaluation edit and document
read routes resolve their child before enforcing the same ownership/link rules.

M8 implemented only the deterministic mock provider in `server/src/ai.js` at this point (the Gemini provider was added on 6 December; see "AI boundary" in Section 2).
It uses separate parent/specialist templates. `POST /api/children/:id/summary`
collects selected-week tasks, observations and events and persists the summary plus
source snapshots in a transaction. Source reads repeat the current access check.
GET returns the latest own-role/own-user summary for the selected week; feedback
is stored in `ai_feedback`. Child accounts are denied. Unsupported real-provider
configuration fails explicitly with 503 rather than silently falling back to mock.

Tasks gained child_id, assigned_by, description, area, due_date and completed_at
through additive migration, preserving the synthetic skeleton records. New tables
are events, documents, ai_summaries, ai_summary_sources and ai_feedback. Documents
store a generated file name, original display name, MIME type, byte count, uploader
and timestamp. Files are private and are read through authorized routes.

For the requested local operations extension, users also support role admin.
The admin role-test bar keeps the actor's token but resolves a fixed demo account
and applies that account's actual API permissions on each preview request. This
is a development extension beyond the assignment's original three roles.

The UI uses a child selector, shared ISO week/year selector and module tabs.
`WorkspacePanels.jsx` connects tasks, events, statistics, documents and AI summaries.
`WeeklyEvaluations.jsx` keeps human observations distinct from the mock AI summary.

Jest/Supertest cover API behavior and permission failures; Vitest checks frontend
ISO week handling. Playwright starts isolated API/frontend instances and validates
the three SRS critical flows plus calendar, files, evaluations and role preview.
See the implementation report for exact results and remaining limitations.


## Calendar, task undo and document storage update

The top child-profile toolbar no longer contains global year/week controls.
Calendar and Tasks share one screen. The calendar requests year/month, displays
a Monday-first 42-cell month grid with event labels and task counts, and filters
the task subtitle by selected day or displayed month. Week filters are local to
evaluations, statistics and AI summaries.

PATCH /api/tasks/:taskId/undo uses the same child-ownership check as complete.
It changes status to open and clears completed_at; repeated undo is safe.

Documents now store their bytes in documents.file_data (SQLite BLOB). The former
stored_name column is retained as a compatibility key, not as a new disk path.
No new uploads folder/static file is created. Protected routes fetch bytes only
after authorization. Legacy seed migration commits and verifies exact bytes before
removing old disk files; missing legacy sources are never replaced with empty data.
