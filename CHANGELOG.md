# Changelog

## 2.0.0 — 2026-12-10

The 2026 refresh: the room is remodelled, the portfolio splits into one themed room per CV,
recruiter mode becomes a one-page CV, and CI now gates every deploy on types, lint and an 85%
test-coverage floor.

### Rooms
- Five themed rooms, one per CV track (Backend, Full Stack, Systems & Performance, AI & Machine
  Learning, Data), plus the Archive, reached through a hallway of doors from any room.
- Each themed room has a centerpiece that holds its projects: a NAS with one drive per project, a
  Linux desktop with project icons, a game console, a neural network whose nodes are projects,
  and a data dashboard. Press E to walk up to it and pick a project.
- The main room is remodelled: desk and monitors, a window that follows the visitor's local time
  (morning, noon, sunset, night), telescope, project board with the highlights, bed, bookshelf
  and string lights.
- Furniture close-ups: the bookshelf has one book per skill group that slides out and opens to
  its technologies; the trophy shelf shows each trophy with a plaque and opens the project behind it.
- Project pages open full screen, growing out of the card or object that opened them, with
  technology icons, covers, demo clips and galleries.
- An intro zooms from Central America into Guatemala City on the first visit of a session.
- Per-room ambience and sound effects synthesized with Web Audio, and music, effects and ambience
  volumes in one Settings panel (with the visitor's name and the language). A toast names each
  song as it starts.
- Phones: an analog joystick and action button, an icon-only nav, a two-column hallway and
  project lists instead of cards.

### Recruiter mode
- One page: portrait, a strip of measured results, the five tracks (each filters the work below),
  selected work, experience, achievements, skills with technology icons, a contact band and a full
  footer.

### Site
- "Dusk Studio" palette and type (Fraunces, Instrument Sans, JetBrains Mono); see DESIGN.md.
- English and Spanish everywhere, switchable at any time.
- Analytics only after the visitor opts in; terms of use and privacy notice in the footer.
- Self-hosted fonts and WebP images: the landing went from 962 kB to 396 kB.
- Quality adapts to the measured frame rate (resolution, shadows); the scene pauses behind a
  full-screen page.

### Content
- 2026 projects (AgroFarm for NASA Space Apps, Galaxy, VioletHat, SkyBlock, Brain Lab, the AI job
  automation risk analysis and more), the Softlogic role, teaching assistantships, AWS Student
  Builder Group leadership, and trophies with their category and shape.
- One source of content in `packages/shared`; the backend syncs it to the database on every start
  without deleting anything (`db:sync-content`).

### Fixes
- An admin PATCH no longer resets the fields it leaves out (Zod 4 applied defaults inside
  `.partial()`, wiping a project's media and unsetting `featured`).
- A contact email that Resend rejects is reported as not delivered instead of sent.
- The API client keeps a path prefix in an absolute `VITE_API_URL` (`https://host/api` used to
  lose `/api`).
- Unknown routes redirect to the room instead of a blank page.
- Local Docker: secrets reach the backend, the frontend proxies `/api` to it, and both hot-reload.

### Engineering
- CI runs typecheck, lint and tests with c8 coverage on every push and pull request; nothing is
  built or deployed if coverage falls under 85% lines, statements and functions or 80% branches.
- Backend routes are tested through the real Express app (now in `src/app.ts`) with Prisma and
  Resend mocked (99% lines); the frontend's stores, API client, rooms, audio, sky and i18n are
  unit tested (95% lines). 226 tests in all.
