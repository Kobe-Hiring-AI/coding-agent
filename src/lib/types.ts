import type { Sandbox } from "@e2b/code-interpreter";

/**
 * Represents an active E2B sandbox session with its associated metadata.
 */
export interface SandboxSession {
    /** The E2B sandbox instance */
    sandbox: Sandbox;
    /** Unique identifier for the sandbox */
    sandboxId: string;
    /** Path to the slackdump database file within the sandbox */
    filePath: string;
}

/**
 * Result of a SQL query execution within the sandbox.
 */
export interface QueryResult {
    success: boolean;
    result?: string;
    error?: string;
}

/**
 * Metrics tracked for sandbox execution, used for reporting.
 */
export interface SandboxMetrics {
    totalQueries: number;
    successfulQueries: number;
    failedQueries: number;
    totalExecutionTimeMs: number;
}

/**
 * Configuration options for creating a sandbox.
 */
export interface SandboxConfig {
    /** Timeout in milliseconds for the sandbox session (default: 1 hour) */
    timeoutMs?: number;
    /** E2B template name to use (default: slack-sqlite-agent) */
    templateName?: string;
    /** Environment variables to inject into the sandbox */
    envs?: Record<string, string>;
}

/**
 * Default configuration values for sandbox creation.
 */
export const DEFAULT_SANDBOX_CONFIG: Required<SandboxConfig> = {
    timeoutMs: 60 * 60 * 1000, // 1 hour
    templateName: process.env.E2B_TEMPLATE_NAME || "report-generator",
    envs: {},
};
