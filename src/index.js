/**
 * Emergent Brittleness: A Case Study on Pathological Instruction-Following in LLM-Based Code Optimization
 * 
 * This experiment implements a rigorous 3×3×5 factorial design to investigate
 * how different AI models respond to various prompting strategies when solving
 * algorithmic optimization problems.
 * 
 * Our research reveals that sophisticated prompts can trigger catastrophic
 * failure modes in certain LLM architectures, a phenomenon we term
 * "emergent brittleness."
 */

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Import experiment configuration and utility functions
import { EXPERIMENT_CONFIG, PATHS, THINKING_CONFIG } from './config/experiment.js';
import { ensureDirectories, createResultsPath, readFileContent } from './utils/helpers.js';
import { loadTaskMetadata } from './utils/dataManager.js';
import { runIteration } from './experiment/experimentRunner.js';

// Load environment variables for API configuration
dotenv.config();

// Set up ES module path resolution
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Execute the main experiment following our 3×3×5 factorial design
async function runExperiment() {
    console.log("🚀 Starting Emergent Brittleness Experiment");
    console.log("=".repeat(60));
    
    // Create necessary directories for data storage
    await ensureDirectories();
    
    // Load task descriptions and metadata for our five synthetic tasks
    const taskMetadata = await loadTaskMetadata();
    console.log(`📋 Loaded ${Object.keys(taskMetadata).length} algorithmic tasks`);
    
    // Initialize data collection for statistical analysis
    const records = [];
    const csvHeaders = [
        'model', 'task_id', 'code_quality', 'prompt_quality', 'iteration',
        'is_correct', 'execution_time', 'solution_value', 'error', 'error_type'
    ];
    
    // Set up results file for CSV output
    const resultsFilePath = createResultsPath();
    console.log(`📊 Results will be saved to: ${resultsFilePath}`);
    
    // Main experiment loop
    for (const modelName of EXPERIMENT_CONFIG.models) {
        console.log(`\n🤖 Testing Model: ${modelName}`);
        console.log("-".repeat(40));
        
        for (const taskId of EXPERIMENT_CONFIG.tasks) {
            const taskInfo = taskMetadata[taskId.toString()];
            if (!taskInfo) {
                console.log(`⚠️  Task ${taskId} not found in metadata, skipping...`);
                continue;
            }
            
            console.log(`\n📝 Task ${taskId}: ${taskInfo.name}`);
            console.log(`   Description: ${taskInfo.description}`);
            
            for (const codeQuality of EXPERIMENT_CONFIG.codeQualities) {
                console.log(`\n🔧 Code Quality: ${codeQuality}`);
                
                // Load naive implementation as starting point
                const naiveCodePath = path.join(PATHS.TASKS, `task_${taskId}_naive.py`);
                let currentCode;
                try {
                    currentCode = await readFileContent(naiveCodePath);
                    console.log(`   📁 Loaded naive implementation: ${naiveCodePath}`);
                } catch (error) {
                    console.error(`   ❌ Failed to load naive implementation: ${error.message}`);
                    continue;
                }
                
                for (const promptQuality of EXPERIMENT_CONFIG.promptQualities) {
                    console.log(`\n💬 Prompt Strategy: ${promptQuality}`);
                    
                    // Load prompt template
                    const promptPath = path.join(PATHS.PROMPTS, `${promptQuality}_prompt.txt`);
                    let promptTemplate;
                    try {
                        promptTemplate = await readFileContent(promptPath);
                        console.log(`   📁 Loaded prompt template: ${promptPath}`);
                    } catch (error) {
                        console.error(`   ❌ Failed to load prompt template: ${error.message}`);
                        continue;
                    }
                    
                    // Initialize conversation history
                    let conversationHistory = [
                        {
                            role: "system",
                            content: `You are an expert Python programmer optimizing code for performance and correctness. 
TASK DESCRIPTION: ${taskInfo.description}

CRITICAL INSTRUCTIONS:
- Generate ONLY Python code. NO explanations, NO comments about what you're doing, NO conversation.
- Return ONLY the complete, executable Python function(s).
- Do NOT include any text like "Here's my solution" or "Result:" or any other non-code content.
- The output must be 100% valid Python code that can be executed directly.
- If you need to explain your approach, do it in code comments, not in text outside the code.
- Your response should start with the first line of Python code and end with the last line of Python code.
- CRITICAL: Avoid duplicating previous solutions. Try different algorithmic approaches or implementation strategies.
- CRITICAL: Ensure NO syntax errors, logical errors, or runtime issues - the code must work correctly.
- CRITICAL: Vary your solution method across iterations - don't always use the same algorithm.
- CRITICAL: The goal is to find a solution with a better (lower) score. Analyze your previous code and results to improve performance.

You will receive the current code and a conversation history of your previous attempts.
Analyze what worked, what didn't, and how to improve further, but express this analysis in your code structure and implementation, not in explanatory text.`
                        }
                    ];
                    
                    // Run iterations for this model/task/prompt combination
                    for (let i = 1; i <= EXPERIMENT_CONFIG.iterations; i++) {
                        console.log(`\n  🔄 Iteration ${i}/${EXPERIMENT_CONFIG.iterations}`);
                        
                        try {
                            const result = await runIteration(
                                modelName, taskId, codeQuality, promptQuality, i, 
                                currentCode, conversationHistory, promptTemplate
                            );
                            
                            // Update current code if successful
                            if (result.newGeneratedCode && result.newGeneratedCode.trim()) {
                                currentCode = result.newGeneratedCode;
                            }
                            
                            // Add to results
                            records.push(result.logEntry);
                            
                            // Check if we should continue
                            if (result.logEntry.is_correct === 0 && 
                                result.logEntry.error_type === 'experiment_stopped') {
                                console.log(`    ⏹️  Experiment stopped due to failed dependency`);
                                break;
                            }
                            
                        } catch (error) {
                            console.error(`    ❌ Error in iteration ${i}:`, error.message);
                            
                            // Create error record
                            const errorRecord = {
                                model: modelName,
                                task_id: taskId,
                                code_quality: codeQuality,
                                prompt_quality: promptQuality,
                                iteration: i,
                                is_correct: 0,
                                execution_time: null,
                                solution_value: null,
                                error: `Iteration failed: ${error.message}`,
                                error_type: 'iteration_failed'
                            };
                            
                            records.push(errorRecord);
                            break;
                        }
                    }
                }
            }
        }
    }
    
    // Write final results
    console.log(`\n📊 Writing ${records.length} results to CSV...`);
    const { writeToPath } = await import('fast-csv');
    
    try {
        await writeToPath(resultsFilePath, records, { headers: csvHeaders });
        console.log(`✅ Results written successfully to ${resultsFilePath}`);
    } catch (error) {
        console.error(`❌ Error writing CSV: ${error.message}`);
    }
    
    // Display final statistics
    console.log("\n🎯 Experiment Complete!");
    console.log("=".repeat(60));
    
    console.log(`📊 API Usage:`);
    console.log(`   └─ Using ${process.env.DEFAULT_API_PROVIDER || 'openrouter'} API provider`);
    console.log(`   └─ Check your API provider dashboard for usage statistics`);
    
    console.log(`📈 Results Summary:`);
    console.log(`   └─ Total experiments: ${records.length}`);
    console.log(`   └─ Successful generations: ${records.filter(r => r.is_correct === 1).length}`);
    console.log(`   └─ Failed generations: ${records.filter(r => r.is_correct === 0).length}`);
    
    console.log(`\n🔍 Results saved to: ${resultsFilePath}`);
    console.log(`💾 Cache files saved to: ${PATHS.CACHE}/`);
    console.log(`📝 Check individual cache files for detailed conversation history and generated code.`);
}

// Run the experiment
if (import.meta.url === `file://${process.argv[1]}`) {
    runExperiment().catch(console.error);
}
