# Project Management Plan (PMP)

> The purpose of this PMP is to practice planning and tracking work in Jira. Keep it short: most of the content is a summary of what you set up in Jira.
> Keep this file at `docs/PMP.md`. Each section is one Jira epic (PMP-1 … PMP-6); mark the epic Done when the section is complete.
> Save screenshots in `docs/img/`.

| Section | Content | Required by |
|---|---|---|
| PMP-1 | Project, Jira setup, team and roles | Week 6 |
| PMP-2 | Work packages (epics) and sprint plan | Week 6 |
| PMP-3 | Progress review: mid-term (v0.1) | Mid-term evaluation (Week 8 / 9) |
| PMP-4 | Progress review: v0.2 | Week 10 |
| PMP-5 | Progress review: final (v1.0) | Final evaluation |
| PMP-6 | Retrospective | Final evaluation |

---

## PMP-1. Project and Team

### Project and Jira Setup

**Project in one sentence:** A web-based decision support platform where parents and specialists share one weekly schedule, task list and record of observations, with an AI summary that supports but never makes decisions.  
**Jira project key:** G4  
**Jira board link:** https://student-team-w5ttem13.atlassian.net/jira/software/projects/G4/boards/1  

### Team and Roles

| Name | Jira / GitHub username | Role |
|---|---|---|
| Selin Nur Seviş | c2328048@student.cankaya.edu.tr / selinsevis | Team lead & contact person, full-stack developer, Jira & PMP owner |
| Göktuğ Eskigöçmen | c202328025@student.cankaya.edu.tr / gokenomi | Full-stack developer, CI & testing owner |

---

## PMP-2. Plan

### Work Packages (Epics)

> One row per Jira epic. Number of tasks = how many tasks you created under that epic.

| Epic | Owner | Number of tasks | Planned sprint(s) |
|---|---|---|---|
| PMP-1 | Selin Nur Seviş | 0 (done before Sprint 1) | – |
| PMP-2 | Selin Nur Seviş | 1 | Sprint 1 |
| PMP-3 | Selin Nur Seviş | 1 | Sprint 2 |
| PMP-4 | Selin Nur Seviş | 1 | Sprint 3 |
| PMP-5 | Selin Nur Seviş | 1 | Sprint 3 |
| PMP-6 | Selin Nur Seviş | 1 | Sprint 4 |
| M1 | Selin Nur Seviş | 8 | Sprint 1, 2, 4 |
| M2 | Selin Nur Seviş | 3 | Sprint 2, 4 |
| M3 | Göktuğ Eskigöçmen | 3 | Sprint 2, 4 |
| M4 | Göktuğ Eskigöçmen | 3 | Sprint 2, 4 |
| M5 | Selin Nur Seviş | 3 | Sprint 3, 4 |
| M6 | Göktuğ Eskigöçmen | 3 | Sprint 3, 4 |
| M7 | Göktuğ Eskigöçmen | 3 | Sprint 3, 4 |
| M8 | Selin Nur Seviş | 3 | Sprint 3, 4 |

M1 also holds the Sprint 1 setup tasks: SRS first version (G4-57), SDD first version (G4-20), the walking skeleton (G4-21 backend, G4-22 frontend) and the README (G4-56).
Each module epic has its API and UI tasks in its development sprint, and its end-to-end test task in Sprint 4.

### Sprint Plan

> One row per Jira sprint. Align sprints with the weekly schedule.

| Sprint | Weeks | Sprint goal | Ends with |
|---|---|---|---|
| Sprint 1 | Week 6 (2–8 Nov) | SDD first version, PMP-2, walking skeleton (v0.0) | Walking skeleton (v0.0), Week 6 |
| Sprint 2 | Weeks 7–8 (9–22 Nov) | M1–M4 and PMP-3, release v0.1 | Release v0.1, mid-term |
| Sprint 3 | Weeks 9–10 (23 Nov–6 Dec) | M5–M8 and PMP-4, release v0.2 | Release v0.2, Week 10 |
| Sprint 4 | Weeks 11–12 (7–20 Dec) | End-to-end tests for M1–M8, coverage, PMP-5 and PMP-6 | Release v1.0, final |

---

## PMP-3. Progress Review: Mid-term (v0.1)

**Date of review:** 2026-11-15 (end of Week 7, middle of Sprint 2)

**Jira board screenshot:**

![Jira board at the end of Week 7](img/pmp3-jira-board.png)

| Epic | Planned for this point | Status (Done / In progress / Not started) |
|---|---|---|
| PMP-1 | Project, Jira setup, team and roles | Done |
| PMP-2 | Work packages and sprint plan | Done |
| PMP-3 | Progress review at the end of Week 7 | In progress (this section) |
| M1 | Sprint 1: SRS, SDD, walking skeleton (v0.0), README · Sprint 2: login API with JWT (G4-23), login page and role routing (G4-24) | In progress: Sprint 1 tasks done and `v0.0` tagged; login API in review; login page not started |
| M2 | Link/unlink API with access check (G4-25), linked specialists page (G4-26) | Not started |
| M3 | Events API (G4-27), weekly schedule view (G4-33) | Not started |
| M4 | Tasks API (G4-34), assign task form and child task list (G4-35) | Not started |

**Work completed since PMP-2**

- Walking skeleton finished and tagged `v0.0`: SQLite → Express (`GET /api/tasks`) → React page (PRs #5, #8).
- README with setup steps, and `.gitignore` for database files, uploads and test output (PR #7).
- GitHub Actions workflow that installs, seeds, runs the backend tests and builds the frontend on every pull request.
- M1 login API (G4-23): synthetic demo users, hashed passwords, `POST /api/auth/login`, `GET /api/auth/me`, `authenticate` and `requireRole` middleware, with API tests.

**Remaining work in Sprint 2 (Week 8)**

M1 login page and role routing, M2, M3, M4, the first end-to-end test running in CI, and release `v0.1` for the mid-term demo.

**Changes to the plan (if any):**

- The final course schedule (announcement of 12 October) places PMP-3 in Week 7, PMP-4 at the mid-term in Week 8, PMP-5 in Week 10 and PMP-6 in Week 11. We moved the PMP-4 task (G4-45) to Sprint 2 and the PMP-5 task (G4-54) to Sprint 3; PMP-6 stays in Sprint 4.
- Two tasks were added to Sprint 1 after PMP-1: README (G4-56) and SRS first version (G4-57). Both are done.
- The collaboration with senior (SENG 440) students was cancelled by the instructor, so there is no separate test team. We hold a weekly team meeting instead and commit the notes to `docs/meetings/`.
- M2–M4 have not started yet, so most of Sprint 2 is concentrated in Week 8. To protect the mid-term demo, we will build the backend of M2 and M4 first, because the end-to-end test and the demo flow depend on them.

---

## PMP-4. Progress Review: v0.2

**Date of review:** 2026-11-24 (Week 9; mid-term evaluation of Week 8)

**Jira board screenshot:**

![Jira board after the mid-term](img/pmp4-jira-board.png)

| Epic | Planned for the mid-term | Status (Done / In progress / Not started) |
|---|---|---|
| PMP-3 | Progress review at the end of Week 7 | Done (merged late, on 22 Nov) |
| PMP-4 | Mid-term progress review | Done (this section) |
| M1 | Login API with JWT (G4-23), login page and role routing (G4-24) | Done (merged 22 Nov) |
| M2 | Link/unlink API with access check (G4-25), linked specialists page (G4-26) | Done (merged 22 Nov) |
| M3 | Events API (G4-27), weekly schedule view (G4-33) | In progress: events can be added and are shown in a monthly calendar (merged 24 Nov); the weekly view is not finished |
| M4 | Tasks API (G4-34), assign task form and child task list (G4-35) | Done (merged 24 Nov) |
| M5–M8 | Planned for Sprint 3 | In progress: first versions of entries, documents, statistics and the mock AI summary are on main |

**Mid-term demo:** given live in class on 16 November from the feature branch, because the pull requests were not merged yet.

**Release v0.1:** tagged on main on 24 November, after PR #14 (M3, M4 and the end-to-end tests) was merged. CI installs, seeds, runs the backend and frontend tests and the Playwright end-to-end tests on every pull request.

**End-to-end tests in CI:** login and role routing; Flow 1 (link and unlink a specialist, the unlinked specialist's token is rejected); Flow 2 (specialist assigns a task, the child completes it, the specialist sees it as done); Flow 3 (mock AI summary with sources).

**Changes to the plan (if any):**

- Pull requests waited for review and merging, so PMP-3 and M1–M2 were merged on 22 November and M3–M4 with v0.1 on 24 November, after the Week 8 deadline. From Sprint 3 on, open pull requests are reviewed and merged within two days.
- M3's weekly schedule view moves to Sprint 3. The monthly calendar stays.
- The end-to-end tests for the three critical flows were finished earlier than planned (Sprint 2 instead of Sprint 4), so the Week 10 requirement is already covered.
- M3, M4 and the first versions of M5–M8 arrived in one large commit (PR #14). From Sprint 3 on, work is committed per Jira task so that each commit and pull request matches one task.
- Sprint 2 was closed on 24 November; unfinished tasks moved to Sprint 3.

---

## PMP-5. Progress Review: Final (v1.0)

**Date of review:** 2026-12-06 (end of Week 10, last day of Sprint 3)

**Jira board screenshot:**

![Jira board at the end of Sprint 3](img/pmp5-jira-board.png)

| Epic | Planned for this point | Status (Done / In progress / Not started) |
|---|---|---|
| PMP-4 | Progress review v0.2 (G4-45) | Done (this pull request series) |
| PMP-5 | Progress review at the end of Sprint 3 (G4-54) | Done (this section) |
| PMP-6 | Retrospective (G4-55) | Not started (Sprint 4) |
| M1 | SRS and SDD final versions (G4-58, G4-59); E2E test (G4-46) | Done (#17, #18) |
| M2 | E2E test (G4-47) | Done |
| M3 | Weekly schedule view (G4-33); E2E test (G4-48) | Done: weekly view merged (#21); E2E test finished early (#23) |
| M4 | E2E test (G4-49) | Done |
| M5 | Entries API with edited mark (G4-37), entries page (G4-38); E2E test (G4-50, Sprint 4) | Done (E2E test in Sprint 4) |
| M6 | Upload/download API (G4-39), documents page (G4-40); E2E test (G4-51) | Done: checked against FR-M6-01…05; E2E test finished early (#24) |
| M7 | Weekly statistics API (G4-41), statistics view (G4-42); E2E test (G4-52) | Done: checked against FR-M7-01…02; E2E test finished early (#25) |
| M8 | AI module with Gemini provider and mock mode (G4-43), AI summary view with sources (G4-44); E2E test (G4-53) | Done: Gemini provider merged (#16) with setup notes in the README (#22); 76 server tests pass |

**Work completed since PMP-4**

- M5 specialist entries finished: one evaluation per specialist, child and ISO week, edited mark, and entries hidden from the child.
- M8 real AI provider: Google Gemini behind `server/src/ai.js` (`AI_MODE=gemini`, `GEMINI_API_KEY`, optional `GEMINI_MODEL`). Only the selected week's records are sent, no call is made when there are no records, and the API returns 503 when the provider is not configured and 502 when the call fails. Mock mode stays the default for tests and CI.
- End-to-end tests for M1, M2, M4 and M8 run in CI.
- SRS and SDD updated to their final versions to match the implemented system (admin role, new endpoints, Gemini design, error codes).

**Remaining work (Sprint 4, 7–20 Dec)**

End-to-end test for M5 (G4-50), branch coverage of at least 60%, the retrospective (PMP-6) and release `v1.0`. Release `v0.2` was tagged on 6 December.

**Changes to the plan (if any):**

- Following the course schedule, this review is held at the end of Week 10 instead of at the final evaluation; the final state at `v1.0` will be summarised in PMP-6.
- The real AI provider was added in Sprint 3, as required for v0.2, instead of being left to the final release.
- Pull requests for Sprint 3 were again opened late in the sprint. In Sprint 4 each task gets its own pull request as soon as it is ready, so that review does not pile up at the end.

---

## PMP-6. Retrospective

**Date:** 2026-12-18 (Week 12, end of Sprint 4)

**Final state at v1.0**

- All epics M1–M8 and PMP-1…PMP-6 are Done in Jira. Each of M1–M8 has an end-to-end test in CI; the last one, for M5 (G4-50), checks that an edited evaluation is marked "Düzenlendi" and that the child cannot see evaluations in the UI or through the API.
- 76 server tests pass with 86% branch coverage (NFR-05 asks for at least 60% at v1.0; CI fails below 60%). The frontend unit tests and 11 Playwright tests pass.
- Release `v1.0` is tagged on main.

**What worked well in using Jira:**

- One epic per module (M1–M8) and per PMP section made ownership clear: each of us knew which epics were ours, and the board showed at a glance what was left before each release.
- Naming branches, commits and pull requests after the Jira key (for example `G4-50-m5-e2e`) linked the code to the task, so progress reviews could be written directly from the board and the pull request list.
- Planning the end-to-end tests as separate tasks under each epic kept testing visible. Several of them were finished a sprint early, which left Sprint 4 for polishing instead of catching up.
- Four two-week sprints that ended on the course deadlines (v0.0, v0.1, v0.2, v1.0) gave a fixed rhythm for reviews and releases.

**What we would do differently:**

- Merge pull requests continuously. In Sprints 2 and 3 pull requests waited until the end of the sprint, so v0.1 and PMP-3 were merged after the Week 8 deadline. The two-day review rule we added in Week 8 helped, but we would set it from the first sprint.
- Keep one task per pull request from the start. PR #14 combined M3, M4 and first versions of M5–M8 in one commit, which made review and the Jira history harder to follow.
- Move tasks across the board while working, not at the end of the sprint, so the board always shows the real state.
- Split large tasks (such as the AI module) into smaller Jira tasks with their own estimates, so a sprint's remaining work is easier to judge.
