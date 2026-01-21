#!/usr/bin/env npx tsx
/**
 * Test script for the Candidate Report Agent.
 * 
 * Runs the agent to analyze the slackdump database and generate a validated report.
 * 
 * Usage: npx tsx test-report-agent.ts [roleTitle] [companySize]
 * Example: npx tsx test-report-agent.ts "Growth Marketing Manager" "Growth"
 */

import { Sandbox } from '@e2b/code-interpreter';
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { AgentReportSchema, type AgentReport } from './src/lib/report-linter';
import { candidateReportAgent } from './src/mastra/agents/candidate-report-agent';

interface RunOptions {
    dbPath?: string;
}

async function runReportAgent(options: RunOptions): Promise<AgentReport | undefined> {
    const { dbPath = path.join(process.cwd(), 'slackdump.db') } = options;

    // Check if database exists
    if (!fs.existsSync(dbPath)) {
        throw new Error(`slackdump.db not found at: ${dbPath}`);
    }

    console.log('✅ Found slackdump.db');
    console.log('📦 Creating sandbox...');

    const apiKey = process.env.E2B_API_KEY;
    if (!apiKey) {
        throw new Error('E2B_API_KEY environment variable is not set');
    }

    const templateName = process.env.E2B_TEMPLATE_NAME || 'report-generator';
    const sandboxFilePath = '/home/user/slackdump.db';
    const linterPath = '/home/user/report-linter.ts';

    let sandbox: InstanceType<typeof Sandbox> | null = null;

    try {
        // Create sandbox
        sandbox = await Sandbox.create(templateName, {
            apiKey,
            timeoutMs: 60 * 60 * 1000, // 1 hour
        });

        console.log(`✅ Sandbox created: ${sandbox.sandboxId}`);

        // Upload slackdump database
        console.log('📤 Uploading slackdump.db...');
        const dbContent = fs.readFileSync(dbPath);
        await sandbox.files.write(sandboxFilePath, dbContent);
        console.log('✅ Database uploaded');

        // Upload linter script
        console.log('📤 Uploading report-linter.ts...');
        const linterContent = fs.readFileSync(path.join(process.cwd(), 'src/lib/report-linter.ts'), 'utf-8');
        await sandbox.files.write(linterPath, linterContent);
        console.log('✅ Linter uploaded');

        // Get database info for context
        const tablesResult = await sandbox.commands.run(`sqlite3 "${sandboxFilePath}" ".tables"`);
        const workspaceResult = await sandbox.commands.run(
            `sqlite3 -header -column "${sandboxFilePath}" "SELECT * FROM WORKSPACE LIMIT 1;"`
        );
        const countResult = await sandbox.commands.run(
            `sqlite3 "${sandboxFilePath}" "SELECT COUNT(*) FROM MESSAGE;"`
        );

        const dbContext = `
Database Info:
- Tables: ${tablesResult.stdout?.trim()}
- Total Messages: ${countResult.stdout?.trim()}
- Workspace: ${workspaceResult.stdout?.trim()}
`;

        console.log('📊 Database context gathered');
        console.log(dbContext);

        // Construct the user message
        const userMessage = `
Analyze this candidate's Slack data and generate a comprehensive performance report.
  
  **Instructions:**
  1. First, **Infer the candidate's Role and Company Stage** from the data.
  2. Infer 5 skill categories with keywords based on the inferred role.
  3. Execute SQL queries to analyze all 4 vectors (Skill Demonstration, Problem Solving, Strategic Trajectory, Collaboration).
  4. Return the final structured report based on your findings.
  
  The database is at: ${sandboxFilePath}
  
  Begin your analysis now. Execute as many queries as needed to build high confidence before generating the report.
`;

        console.log('🤖 Starting agent analysis...');
        console.log('⏳ This may take several minutes...\n');

        // Run the agent with structured output
        const result = await candidateReportAgent.generate(userMessage, {
            maxSteps: 50,
            structuredOutput: {
                schema: AgentReportSchema,
                model: process.env.MODEL || 'anthropic/claude-sonnet-4-20250514', // Use separate model for structuring to ensure tools are called
            },
            onStepFinish: (step) => {
                const toolCalls = (step as any).toolCalls || [];
                if (toolCalls.length > 0) {
                    for (const toolCall of toolCalls) {
                        console.log(`🔧 Tool: ${toolCall.toolName || toolCall.function?.name || 'unknown'}`);
                    }
                }
            },
        });

        console.log('\n📝 Agent completed analysis');

        // Get the structured output
        const report = result.object as AgentReport | undefined;

        if (report) {
            // Validate with our schema
            const validation = AgentReportSchema.safeParse(report);
            if (validation.success) {
                console.log('✅ Report validated successfully!');
                console.log('\n📄 Final Report:');
                console.log(JSON.stringify(validation.data, null, 2));

                // Save to local file
                const outputPath = path.join(process.cwd(), 'output-report.json');
                fs.writeFileSync(outputPath, JSON.stringify(validation.data, null, 2));
                console.log(`\n💾 Report saved to: ${outputPath}`);

                return validation.data;
            } else {
                console.error('❌ Report validation failed:');
                console.error(JSON.stringify(validation.error.format(), null, 2));
            }
        } else {
            console.log('⚠️ No structured output returned');
            console.log('Agent text response:', result.text);
        }

    } finally {
        if (sandbox) {
            console.log('\n🧹 Cleaning up sandbox...');
            await sandbox.kill();
            console.log('✅ Sandbox killed');
        }
    }
}

// CLI entry point
async function main() {
    try {
        await runReportAgent({});
    } catch (error) {
        console.error('❌ Error:', error instanceof Error ? error.message : error);
        process.exit(1);
    }
}

main();
