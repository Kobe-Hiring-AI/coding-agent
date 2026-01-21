#!/usr/bin/env -S npx tsx
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { z } from "zod";

// --- Sub-Schemas based on your UI Components ---

const EvidenceCardSchema = z.object({
    id: z.string().describe("Unique UUID for the evidence card"),
    skillId: z.string().describe("Must match the ID of the parent skill"),
    type: z.enum(["message", "thread", "pr", "document"]).describe("The type of evidence found in Slack"),
    content: z.string().describe("A specific quote or summary of the work done"),
    date: z.string().describe("Format: DD Mon YYYY"),
    url: z.string().optional().describe("Link to the slack message if available"),
});

const ProjectSchema = z.object({
    id: z.string(),
    name: z.string(),
    description: z.string(),
    impact: z.string().describe("Quantifiable impact if possible"),
});

const InitiativeSchema = z.object({
    id: z.string(),
    name: z.string().describe("Name of the large scale initiative"),
    goal: z.string().describe("The primary objective of this initiative"),
    role: z.string().describe("The candidate's role in this specific initiative"),
    timeframe: z.string().describe("e.g. 'Q1 2024' or 'Mar - Jun 2025'"),
    projects: z.array(ProjectSchema).describe("List of sub-projects delivered under this initiative"),
});

const SkillSchema = z.object({
    id: z.string(),
    name: z.string().describe("The name of the inferred skill (e.g. 'Strategic Planning')"),
    score: z.number().min(0).max(100).describe("0-100 proficiency score calculated in the analysis"),
    percentile: z.number().min(0).max(100).describe("Comparative percentile against peers"),
    tag: z.enum(["Spike", "Solid", "Growth Edge"]).describe("Spike = >80, Solid = 40-80, Growth Edge = <40"),
    description: z.string().describe("A 1-sentence summary of how they demonstrate this skill"),
});

// --- Main Report Schema ---

export const AgentReportSchema = z.object({
    profile: z.object({
        name: z.string(),
        role: z.string(),
        analysisPeriod: z.string().describe("e.g. '26 Mar 2024 – 13 Nov 2025'"),
        primaryRoleFit: z.string().describe("The calculated primary role fit"),
        secondaryRoleFits: z.array(z.string()).describe("2-3 other roles they might fit"),
    }),

    // These drive the "ProfileHome" cards
    metaSpikes: z.array(z.string()).describe("Top 3-4 overarching superpowers (e.g. '0-to-1 Builder')"),
    developmentAreas: z.array(z.string()).describe("Top 2-3 areas for improvement"),

    // These drive the "SkillsAndProofBand"
    skills: z.array(SkillSchema),
    evidenceCards: z.array(EvidenceCardSchema).describe("Flattened list of evidence linked to skills by skillId"),
    initiatives: z.array(InitiativeSchema),
});

// Type inference for usage in your React App
export type AgentReport = z.infer<typeof AgentReportSchema>;

// --- Execution Logic ---

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    const reportPath = path.join(__dirname, "report.json");

    console.log(`Linting report at: ${reportPath}`);

    if (!fs.existsSync(reportPath)) {
        console.error("❌ report.json not found in the same directory.");
        process.exit(1);
    }

    try {
        const data = fs.readFileSync(reportPath, "utf-8");
        const json = JSON.parse(data);
        const result = AgentReportSchema.safeParse(json);

        if (result.success) {
            console.log("✅ Report is valid!");
            process.exit(0);
        } else {
            console.error("❌ Report validation failed:");
            console.error(JSON.stringify(result.error.format(), null, 2));
            process.exit(1);
        }
    } catch (error) {
        console.error("❌ Error reading or parsing file:", error);
        process.exit(1);
    }
}