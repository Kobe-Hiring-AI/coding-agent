## Context
The goal is to analyze Slackdump SQLite databases to infer candidate performance. We have a reference prompt (`spec/report-prompt.md`) and a validator (`spec/report-linter.ts`).

## Goals / Non-Goals
- **Goals:**
    - Autonomous analysis using `sqlite3`.
    - Strict JSON output.
    - Self-correction via `report-linter.ts`.
- **Non-Goals:**
    - Vector embeddings (Strict constraint: Pure SQL).
    - Data ingestion (Assumes DB is mounted).

## Decisions
- **Decision:** Use a single Agent with `sqlite3` tool access.
    - **Why:** The prompt requires iterative exploration which fits the Agent model well.
- **Decision:** Run linter inside Sandbox.
    - **Why:** Keeps the loop tight and secure; prevents invalid JSON from leaving the sandbox.
- **Decision:** Use `report-prompt.md` as the core System Prompt.
    - **Why:** It contains the domain logic and "Language Principle".

## Risks / Trade-offs
- **Risk:** SQL generation complexity.
    - **Mitigation:** Provide schema clearly in system prompt (as done in `spec/report-prompt.md`).
- **Risk:** Token context limit with large query results.
    - **Mitigation:** Agent must paginate or limit `sqlite3` outputs (e.g., `LIMIT 20`).

## Open Questions
- None at this stage.
