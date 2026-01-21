import 'dotenv/config';
import { codingAgent } from './src/mastra/agents/coding-agent';

async function main() {
    console.log('🚀 Starting bash command demo...\n');

    const result = await codingAgent.generate(
        `First create a sandbox, then run this command in it:
    ls -la && echo 'Hello from bash!'
    
    Show me the complete output.`,
        {
            maxSteps: 10,
        },
    );

    console.log('\n📋 Agent Response:\n');
    console.log(result.text);
}

main().catch(console.error);
