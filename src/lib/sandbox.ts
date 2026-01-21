import { Sandbox } from "@e2b/code-interpreter";
import {
    type QueryResult,
    type SandboxConfig,
    type SandboxSession,
    DEFAULT_SANDBOX_CONFIG,
} from "./types";

// Store active sandbox sessions
const activeSandboxes = new Map<string, SandboxSession>();

/**
 * Creates an isolated E2B sandbox for a slackdump file.
 * Downloads the file from a signed URL and makes it available in the sandbox.
 */
export async function createSandbox(
    signedUrl: string,
    config: SandboxConfig = {},
): Promise<SandboxSession> {
    const apiKey = process.env.E2B_API_KEY;
    if (!apiKey) {
        throw new Error("E2B_API_KEY environment variable is not set");
    }

    const { timeoutMs, templateName, envs } = { ...DEFAULT_SANDBOX_CONFIG, ...config };

    // Database file path is always fixed to ensure consistency
    const filePath = "/home/user/slackdump.db";

    // Create the sandbox using our custom template with sqlite3 installed
    const sandbox = await Sandbox.create(templateName, {
        apiKey,
        timeoutMs,
        envs,
    });

    const sandboxId = sandbox.sandboxId;

    try {
        // First, verify that sqlite3 is available in the sandbox
        const sqliteCheck = await sandbox.commands.run("which sqlite3");
        if (sqliteCheck.exitCode !== 0) {
            throw new Error(
                "sqlite3 not found in sandbox. Did you build the custom E2B template? Run: npm run e2b:build:prod",
            );
        }

        // Download the file into the sandbox using wget
        const downloadResult = await sandbox.commands.run(
            `wget -q -O "${filePath}" "${signedUrl}"`,
        );

        if (downloadResult.exitCode !== 0) {
            throw new Error(`Failed to download file: ${downloadResult.stderr}`);
        }

        // Verify the database file exists and is valid
        const verifyResult = await sandbox.commands.run(
            `test -f "${filePath}" && sqlite3 "${filePath}" ".tables"`,
        );

        if (verifyResult.exitCode !== 0) {
            throw new Error(`File verification failed: ${verifyResult.stderr}`);
        }

        const session: SandboxSession = {
            sandbox,
            sandboxId,
            filePath,
        };

        // Store the session for later cleanup
        activeSandboxes.set(sandboxId, session);

        return session;
    } catch (error) {
        // Clean up on error
        await sandbox.kill();
        throw error;
    }
}

/**
 * Execute a SQL query against the slackdump database in the sandbox.
 * Returns the query results as a string.
 */
export async function executeSqlQuery(
    sandboxId: string,
    query: string,
): Promise<QueryResult> {
    const session = activeSandboxes.get(sandboxId);
    if (!session) {
        return { success: false, error: "Sandbox session not found" };
    }

    // Sanitize the query - basic protection against injection
    const sanitizedQuery = query.replace(/"/g, '\\"');

    // Add query timeout and row limit for safety
    const safeQuery = `
sqlite3 -header -column "${session.filePath}" ".timeout 30000" "${sanitizedQuery}" 2>&1 | head -n 1000
  `.trim();

    try {
        const result = await session.sandbox.commands.run(safeQuery, {
            timeoutMs: 35000, // 35 second timeout
        });

        if (result.exitCode !== 0) {
            return {
                success: false,
                error: result.stderr || "Query execution failed",
            };
        }

        return {
            success: true,
            result: result.stdout || "Query completed with no results",
        };
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : "Query execution failed",
        };
    }
}

/**
 * Get information about the database schema and row counts.
 */
export async function getDatabaseInfo(sandboxId: string): Promise<QueryResult> {
    const session = activeSandboxes.get(sandboxId);
    if (!session) {
        return { success: false, error: "Sandbox session not found" };
    }

    const schemaQuery = `
sqlite3 "${session.filePath}" "
SELECT
  m.name as table_name,
  (SELECT COUNT(*) FROM '\"' || m.name || '\"') as row_count
FROM sqlite_master m
WHERE m.type = 'table' AND m.name NOT LIKE 'sqlite_%'
ORDER BY row_count DESC;

SELECT '---TABLE SCHEMAS---';

SELECT name, sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%';
"
  `.trim();

    try {
        const result = await session.sandbox.commands.run(schemaQuery, {
            timeoutMs: 30000,
        });

        if (result.exitCode !== 0) {
            return {
                success: false,
                error: result.stderr || "Failed to get database info",
            };
        }

        return {
            success: true,
            result: result.stdout,
        };
    } catch (error) {
        return {
            success: false,
            error:
                error instanceof Error ? error.message : "Failed to get database info",
        };
    }
}

/**
 * Execute an arbitrary bash command in the sandbox.
 */
export async function executeBashCommand(
    sandboxId: string,
    command: string,
): Promise<string> {
    const session = activeSandboxes.get(sandboxId);
    if (!session) {
        return "Error: Sandbox session not found";
    }

    try {
        const result = await session.sandbox.commands.run(command, {
            timeoutMs: 30000,
        });

        let output = "";
        if (result.stdout) {
            output += result.stdout;
        }
        if (result.stderr) {
            output += (output ? "\n" : "") + result.stderr;
        }

        // Truncate if too long
        const maxLength = 50000;
        if (output.length > maxLength) {
            output = output.substring(0, maxLength) + "\n... (output truncated)";
        }

        return output || "(no output)";
    } catch (error) {
        return `Error: ${error instanceof Error ? error.message : "Command execution failed"}`;
    }
}

/**
 * Get a sandbox session by ID.
 */
export function getSandbox(sandboxId: string): SandboxSession | undefined {
    return activeSandboxes.get(sandboxId);
}

/**
 * Kill and cleanup a sandbox session.
 */
export async function killSandbox(sandboxId: string): Promise<void> {
    const session = activeSandboxes.get(sandboxId);
    if (session) {
        try {
            await session.sandbox.kill();
        } catch (error) {
            console.error(`Error killing sandbox ${sandboxId}:`, error);
        }
        activeSandboxes.delete(sandboxId);
    }
}

/**
 * Kill all active sandbox sessions (for cleanup on shutdown).
 */
export async function killAllSandboxes(): Promise<void> {
    const killPromises = Array.from(activeSandboxes.keys()).map(killSandbox);
    await Promise.allSettled(killPromises);
}
