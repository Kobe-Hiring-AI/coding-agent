## ADDED Requirements

### Requirement: Candidate Report Generation
The system SHALL generate a structured JSON performance report from a Slackdump SQLite database.

#### Scenario: Generate Report
- **WHEN** the agent is invoked with a candidate role and company size
- **THEN** it must analyze the SQLite database using SQL queries to extract 4 performance vectors
- **AND** return a JSON object strictly matching `AgentReportSchema`.

### Requirement: Self-Validation
The system MUST validate the generated report against the `AgentReportSchema` before returning it.

#### Scenario: Validation Failure
- **WHEN** the generated JSON fails the `report-linter.ts` check
- **THEN** the agent must interpret the error
- **AND** regenerate the JSON to fix the issues.

### Requirement: Pure SQL Analysis
The system MUST uses only standard SQL/`sqlite3` for analysis, without vector embeddings.

#### Scenario: Keyword Analysis
- **WHEN** analyzing "Skill Demonstration Profile"
- **THEN** the agent executes SQL `LIKE` queries to find keywords in `MESSAGE.TXT`.
