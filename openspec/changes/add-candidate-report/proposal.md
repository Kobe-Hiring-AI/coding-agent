# Change: Add Candidate Report Agent

## Why
We need to automate the analysis of candidate Slackdump data to produce a "Skill & Performance Graph" report. Currently, this process is manual or undefined. Adapting the `report-prompt.md` logic into a Mastra agent will allow for consistent, strictly typed, and autonomous reporting.

## What Changes
- **New Capability:** `candidate-report`
- **New Agent:** `CandidateReportAgent`
- **Integration:** Binds `sqlite3` (E2B), `report-linter` (Validation), and the `report-prompt.md` logic into a unified workflow.
- **Output:** A strict JSON report adhering to `report-linter.ts` schema.

## Impact
- **Affected Specs:** `candidate-report` (New)
- **Affected Code:**
    - `src/agents/candidate-report-agent.ts` (New)
    - `src/tools/` (Potential new tools for specific SQL vectors if not raw SQL)
- **Dependencies:** `sqlite3` binary in E2B sandbox.
