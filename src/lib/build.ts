import 'dotenv/config';
import { Template, defaultBuildLogger } from 'e2b';
import { template } from './template';

/**
 * Build the E2B template for development.
 * Uses fewer resources for faster iteration.
 */
export async function buildDev() {
    console.log('🔨 Building E2B template (dev)...');

    const result = await Template.build(template, {
        alias: "report-generator-dev",
        cpuCount: 1,
        memoryMB: 1024,
        onBuildLogs: defaultBuildLogger(),
    });

    console.log('✅ Template built successfully!');
    console.log('   Alias:', result.alias);
    console.log('   Template ID:', result.templateId);
    return result;
}

/**
 * Build the E2B template for production.
 * Uses more resources for better performance.
 */
export async function buildProd() {
    console.log('🔨 Building E2B template (production)...');

    const result = await Template.build(template, {
        alias: "report-generator",
        cpuCount: 2,
        memoryMB: 2048,
        onBuildLogs: defaultBuildLogger(),
    });

    console.log('✅ Template built successfully!');
    console.log('   Alias:', result.alias);
    console.log('   Template ID:', result.templateId);
    return result;
}

// CLI entry point
if (process.argv[1]?.endsWith('build.ts')) {
    const mode = process.argv[2] || 'dev';

    if (mode === 'prod' || mode === 'production') {
        buildProd().catch(console.error);
    } else {
        buildDev().catch(console.error);
    }
}
