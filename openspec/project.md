# Project Context

## Purpose

To build a Mastra-based agent that mounts a candidate's Slackdump SQLite database into an E2B sandbox. The agent uses the pre-installed `sqlite3` binary to autonomously explore the data, validate findings via a local linter, and return a strictly typed JSON report file via API.

## Tech Stack

* **Core:** TypeScript, Node.js, Mastra
* **Environment:** E2B Sandbox (Runtime)
* **Data Tools:** `sqlite3` CLI (Pre-installed binary for direct DB interaction), SQLite Database
* **Validation:** Zod (Strict schema enforcement)

## Project Conventions

### Code Style

* **Strict Typing:** No `any`. All agent outputs must match the Zod schema.
* **Semantic IDs:** Use kebab-case descriptive IDs (e.g., `strategic-planning`) for readable linking between Skills and Evidence.

### Architecture Patterns

* **Sandbox-Native:** The SQLite DB is present in the E2B sandbox at startup. The agent executes shell commands (`sqlite3 ...`) directly.
* **Deep Context Loop:** The agent is autonomous. It should execute as many exploratory queries as necessary to build high confidence before generating the report.
* **Linter-Driven:** 1. Generate `report.json` → 2. Run `report-linter.ts` → 3. If valid, return file via API. If invalid, fix and retry.

### Testing Strategy

* **Self-Correction:** The agent must run the linter script itself inside the sandbox to verify output validity.
* **Snapshotting:** Verify that specific input databases yield consistent JSON report structures.

### Git Workflow

* **Tooling:** **Jujutsu (`jj`)** for local version control.
* **Strategy:** Use `jj` for local commit stacks, but push to GitHub to maintain a standard Pull Request workflow for team review.

## Domain Context

* **Performance Proxy:** Slack messages are analyzed as a proxy for work performance.
* **Evidence Cards:** Every claimed skill must be backed by a specific message or artifact found in the DB.
* **Terminology:** "Spike" (>80), "Solid" (40-80), "Growth Edge" (<40).

## Important Constraints

* **Expert SQL Assumption:** The agent is an expert data analyst. Do not instruct it on SQL syntax; simply provide the schema and the goal.
* **No Vectorization:** Pure SQL investigation only. No embeddings or semantic search services.
* **Referential Integrity:** The agent must ensure `skillId` in evidence cards matches `id` in skills using the linter.

## External Dependencies

* **LLM Provider:** Anthropic/OpenAI (via Mastra).
* **Data Source:** Slackdump SQLite exports (mounted in sandbox).