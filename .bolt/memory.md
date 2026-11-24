# Project memory

## Product intent & audience

- **Place Value Pals (PVP):** educational math game teaching place value; student-facing.
- Runs in two modes: **standalone** (direct, owns progress persistence) and **embedded** (inside SproutDesk host via iframe/bridge).
- Lessons are structured as "quests" with ~10 questions each; lesson 1 is a "build-it" activity type.

## Brand personality & voice

- Friendly, child-oriented naming ("Pals," "Sprout," "quest").
- UI surfaces host-branding touchpoints (e.g. "Saved to SproutDesk" banner).

## Visual design & UX direction

- Embedded flow: waiting screen → `HOST_INIT` → HomeHub (quest picker) → gameplay → ResultsView with save banner.
- Quest picker on HomeHub shows completed lessons; can be driven by host-supplied override instead of local persistence.
- Gameplay is driven by real button clicks (testable via DOM).
- Trusted-origin gating: untrusted origins cannot hydrate the app; it stays on the waiting screen.

## Decisions, constraints & rationale

- **localStorage isolation (invariant):** embedded mode must never read/write `localStorage` at any point — mount, pre-`HOST_INIT`, hash changes, HomeHub render, gameplay, save. Only standalone mode may use key `pvp_lessons_v2_<studentId>`.
- Rationale: host (SproutDesk) owns progress in embedded mode; the game must not duplicate or race that state.
- Bridge protocol signals: `GAME_READY` (app→host), `HOST_INIT` (host→app), `LEVEL_COMPLETED` (app→host, trusted origin only).
- `HomeHub` accepts optional `completedOverride` prop; `getTodaysQuest` accepts an override and skips its localStorage read when present — standalone defaults unchanged.
- Out of scope: gameplay logic, bridge protocol, SproutDesk, Firebase — do not alter.
- Tooling: Vite + React + TypeScript (`tsc --noEmit` for typecheck); Vitest for tests (full-render integration tests via `@testing-library/react`-style DOM driving).
- Install note: sandbox required `--legacy-peer-deps` due to a pre-existing peer-range conflict; no dependency versions changed.
- No publish/deploy steps in this workflow.

## Open questions & assumptions

- Full bridge protocol spec lives outside this memory; only the signals touched here are recorded.
- Lesson types beyond "build-it" exist but aren't enumerated here.
- Standalone progress schema (`pvp_lessons_v2_<studentId>`) shape is not detailed here.