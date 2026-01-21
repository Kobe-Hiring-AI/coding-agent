import { Template } from "e2b";

/**
 * E2B sandbox template for Slack SQLite Agent.
 * Pre-installs required dependencies for database operations.
 */
export const templateName = "report-generator";

export const template = Template()
    .fromNodeImage("24")
    .aptInstall(["git", "curl", "wget", "sqlite3"])
    .runCmd("sudo apt-get update && sudo apt-get install -y sqlite3 wget")
    .npmInstall(["tsx", "zod"], { g: true })
    .runCmd('echo "Dependencies installed!"');
