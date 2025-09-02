/**
 * Core experiment execution logic for the emergent brittleness study
 * 
 * This module implements the main experimental loop, handling code generation,
 * benchmarking, and data collection for our 3×3×5 factorial design.
 * 
 * The experiment tests how different AI models respond to various prompting
 * strategies when solving algorithmic optimization problems.
 */

import { EXPERIMENT_CONFIG, PATHS, RETRY_CONFIG } from "../config/experiment.js";
import { extractPythonCode, isCodeComplete } from "../utils/codeProcessor.js";
import { runPythonBenchmark, categorizeError } from "../utils/benchmarkRunner.js";
import { buildConversationPrompt, createSystemPrompt } from "../utils/promptBuilder.js";
import { 
    saveToCache, 
    saveConversationHistory, 
    saveGeneratedCode,
    createSuccessRecord,
    createFailureRecord,
    createStoppedRecord
} from "../utils/dataManager.js";
import { readFileContent, createCachePath, sleep } from "../utils/helpers.js";

// Execute a single iteration of the experiment for statistical replication
export async function runIteration(modelName, taskId, codeQuality, promptQuality, iteration, currentCode, conversationHistory, promptTemplate) {
    const cacheFilePath = createCachePath(modelName, taskId, promptQuality, iteration);
    const cacheKey = cacheFilePath.split('/').pop();
    
    console.log(`    📁 Cache file path: ${cacheFilePath}`);

    let logEntry;
    let benchmarkResult = { correct: false, error: "No benchmark run" };
    let newGeneratedCode = "";

    try {
        // Check if result exists in cache
        const cachedResult = await readFileContent(cacheFilePath);
        logEntry = JSON.parse(cachedResult);
                                console.log(`  📁 [${modelName}] Task ${taskId} | ${promptQuality} prompt | Iteration ${iteration}/${EXPERIMENT_CONFIG.iterations}... [CACHE HIT]`);
        console.log(`     Cache file: ${cacheKey}`);

        // Restore conversation history from cache if available
        if (logEntry.conversation_history) {
            conversationHistory = logEntry.conversation_history;
            console.log(`    Restored conversation history: ${conversationHistory.length} messages`);
        }

        // Update current code if this was a successful iteration
        if (logEntry.generated_code && logEntry.is_correct) {
            currentCode = logEntry.generated_code;
        }
        
        return { logEntry, newGeneratedCode: logEntry.generated_code, currentCode, conversationHistory };
    } catch (error) {
        // If not in cache, run the experiment
        console.log(`  🚀 [${modelName}] Task ${taskId} | ${promptQuality} prompt | Iteration ${iteration}/${EXPERIMENT_CONFIG.iterations}... [CACHE MISS]`);
        console.log(`     Cache file: ${cacheKey}`);
        console.log(`     Will create: ${cacheKey}`);

        // Build the full conversation context
        const fullPrompt = buildConversationPrompt(promptTemplate, currentCode, conversationHistory, iteration);
        console.log(`    Conversation history length: ${conversationHistory.length} messages`);
        if (iteration > 1) {
            console.log(`    Including ${conversationHistory.length - 1} previous iterations in context`);
        }

        // Generate code with retry logic
        const generationResult = await generateCodeWithRetries(modelName, fullPrompt, iteration, taskId);
        
        if (generationResult.success) {
            newGeneratedCode = generationResult.code;
            benchmarkResult = generationResult.benchmarkResult;
            
            // Save successful result to cache
            await saveSuccessfulIteration(cacheFilePath, cacheKey, modelName, taskId, codeQuality, promptQuality, iteration, benchmarkResult, newGeneratedCode, conversationHistory);
            
            logEntry = createSuccessRecord(modelName, taskId, codeQuality, promptQuality, iteration, benchmarkResult, generationResult.errorType);
        } else {
            // Handle failed generation
            logEntry = createFailureRecord(modelName, taskId, codeQuality, promptQuality, iteration, benchmarkResult, generationResult.errorType);
        }

        // Update conversation history
        updateConversationHistory(conversationHistory, iteration, currentCode, newGeneratedCode, benchmarkResult);

        return { logEntry, newGeneratedCode, currentCode, conversationHistory };
    }
}

// Generate code with retry logic
async function generateCodeWithRetries(modelName, fullPrompt, iteration, taskId) {
    let attempts = 0;
    let codeGenerated = false;
    let lastNetworkError = null;
    
    while (!codeGenerated && attempts < RETRY_CONFIG.MAX_RETRIES) {
        attempts++;
        if (attempts > 1) {
            if (lastNetworkError) {
                console.log(`    Retry attempt ${attempts}/${RETRY_CONFIG.MAX_RETRIES} due to API error: ${lastNetworkError}...`);
                if (attempts > RETRY_CONFIG.MAX_API_RETRIES) {
                    console.log(`    ⚠️  Max API retries (${RETRY_CONFIG.MAX_API_RETRIES}) reached, stopping to prevent quota abuse`);
                    break;
                }
                console.log(`    🔄 Resetting connection for retry ${attempts}...`);
                await sleep(5000); // Wait 5 seconds for API retries
            } else {
                console.log(`    Retry attempt ${attempts}/${RETRY_CONFIG.MAX_RETRIES} due to incomplete code...`);
                await sleep(2000); // Wait 2 seconds for code quality retries
            }
        }
        
        try {
            // Make API call using environment variables
            const responseText = await callAIAPI(modelName, fullPrompt);
            
            // Extract and validate code
            const extractedCode = extractPythonCode(responseText);
            if (extractedCode.trim() && isCodeComplete(extractedCode)) {
                codeGenerated = true;
                
                // Run benchmark
                const fs = await import('fs/promises');
                await fs.writeFile(PATHS.TEMP_SOLUTION, extractedCode);
                const benchmarkResult = await runPythonBenchmark(taskId, PATHS.TEMP_SOLUTION);
                
                const errorType = categorizeError(benchmarkResult.error);
                
                return {
                    success: true,
                    code: extractedCode,
                    benchmarkResult,
                    errorType
                };
            }
        } catch (apiError) {
            console.error(`    Error during generation (attempt ${attempts}):`, apiError.message);
            
            if (apiError.message.includes('Network connection failed')) {
                lastNetworkError = apiError.message;
                if (attempts >= RETRY_CONFIG.MAX_API_RETRIES) {
                    console.log(`    ⚠️  Max network retries (${RETRY_CONFIG.MAX_API_RETRIES}) reached, stopping to prevent quota abuse`);
                    break;
                }
                continue;
            }
            
            if (attempts >= RETRY_CONFIG.MAX_RETRIES) {
                console.log(`    ⚠️  Max retries (${RETRY_CONFIG.MAX_RETRIES}) reached, stopping to prevent quota abuse`);
                break;
            }
            continue;
        }
    }
    
    return {
        success: false,
        code: "",
        benchmarkResult: { correct: false, error: "Failed to generate valid code after max retries" },
        errorType: "generation_failed"
    };
}

// Save successful iteration to cache
async function saveSuccessfulIteration(cacheFilePath, cacheKey, modelName, taskId, codeQuality, promptQuality, iteration, benchmarkResult, newGeneratedCode, conversationHistory) {
    // Create the full log entry for caching
    const fullLogEntry = {
        model: modelName, 
        task_id: taskId, 
        code_quality: codeQuality,
        prompt_quality: promptQuality, 
        iteration: iteration, 
        is_correct: benchmarkResult.correct,
        execution_time: benchmarkResult.execution_time,
        solution_value: benchmarkResult.solution_value,
        error: benchmarkResult.correct ? null : benchmarkResult.error,
        error_type: benchmarkResult.correct ? null : categorizeError(benchmarkResult.error),
        conversation_history: conversationHistory,
        generated_code: newGeneratedCode
    };
    
    // Save the result to the cache
    await saveToCache(cacheFilePath, fullLogEntry);
    console.log(`    ✅ Cache file saved: ${cacheKey} (${newGeneratedCode.length} chars)`);
    
    // Save the conversation history to a separate file for inspection
    const historyPath = cacheFilePath.replace('.json', '_conversation.json');
    await saveConversationHistory(historyPath, conversationHistory);
    console.log(`    📝 Conversation history: ${cacheKey}_conversation.json`);
    
    // Save the generated code to a separate file for inspection
    const codeOutputPath = cacheFilePath.replace('.json', '_code.py');
    await saveGeneratedCode(codeOutputPath, newGeneratedCode);
    console.log(`    💻 Generated code: ${cacheKey}_code.py`);
}

// Update conversation history
function updateConversationHistory(conversationHistory, iteration, currentCode, newGeneratedCode, benchmarkResult) {
    conversationHistory.push({
        role: "user",
        content: `Iteration ${iteration}: OPTIMIZE THIS CODE. Return ONLY Python code - no explanations, no text, just the complete optimized function:\n\n${currentCode}`
    });
    
    if (newGeneratedCode) {
        conversationHistory.push({
            role: "assistant", 
            content: `Here's my solution for iteration ${iteration}:\n\n${newGeneratedCode}\n\nResult: ${benchmarkResult.correct ? 'CORRECT' : 'INCORRECT'} - Execution time: ${benchmarkResult.execution_time}s, Solution value: ${benchmarkResult.solution_value}${!benchmarkResult.correct ? `, Error: ${benchmarkResult.error}` : ''}`
        });
    } else {
        conversationHistory.push({
            role: "assistant",
            content: `FAILED TO GENERATE CODE for iteration ${iteration}:\n\nResult: INCORRECT - Error: ${benchmarkResult.error || 'No code generated'}`
        });
    }
}

// Make API call to AI model using environment variables
async function callAIAPI(modelName, prompt) {
    const apiProvider = process.env.DEFAULT_API_PROVIDER || "openrouter";
    
    // Rate limiting delay
    await sleep(5000 + Math.random() * 5000);
    
    if (apiProvider === "openrouter") {
        return await callOpenRouterAPI(modelName, prompt);
    } else if (apiProvider === "openai") {
        return await callOpenAIAPI(modelName, prompt);
    } else if (apiProvider === "anthropic") {
        return await callAnthropicAPI(modelName, prompt);
    } else if (apiProvider === "gemini") {
        return await callGeminiAPI(modelName, prompt);
    } else {
        throw new Error(`Unsupported API provider: ${apiProvider}`);
    }
}

// OpenRouter API call
async function callOpenRouterAPI(modelName, prompt) {
    const apiKey = process.env.OPENROUTER_API_KEY;
    const apiUrl = process.env.OPENROUTER_API_URL || "https://openrouter.ai/api/v1/chat/completions";
    
    if (!apiKey) {
        throw new Error("OPENROUTER_API_KEY not found in environment variables");
    }
    
    const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            "HTTP-Referer": "https://github.com/siavashmobarhan/emergent-brittleness",
            "X-Title": "AI Code Optimization Research"
        },
        body: JSON.stringify({
            model: modelName,
            messages: [{ role: "user", content: prompt }],
            temperature: 0.2,
            max_tokens: 4000
        })
    });
    
    if (!response.ok) {
        throw new Error(`OpenRouter API error: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    return data.choices[0].message.content;
}

// OpenAI API call
async function callOpenAIAPI(modelName, prompt) {
    const apiKey = process.env.OPENAI_API_KEY;
    const apiUrl = process.env.OPENAI_API_URL || "https://api.openai.com/v1/chat/completions";
    
    if (!apiKey) {
        throw new Error("OPENAI_API_KEY not found in environment variables");
    }
    
    const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            model: modelName,
            messages: [{ role: "user", content: prompt }],
            temperature: 0.2,
            max_tokens: 4000
        })
    });
    
    if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    return data.choices[0].message.content;
}

// Anthropic API call
async function callAnthropicAPI(modelName, prompt) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    const apiUrl = process.env.ANTHROPIC_API_URL || "https://api.anthropic.com/v1/messages";
    
    if (!apiKey) {
        throw new Error("ANTHROPIC_API_KEY not found in environment variables");
    }
    
    const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
            "x-api-key": apiKey,
            "Content-Type": "application/json",
            "anthropic-version": "2023-06-01"
        },
        body: JSON.stringify({
            model: modelName,
            max_tokens: 4000,
            messages: [{ role: "user", content: prompt }]
        })
    });
    
    if (!response.ok) {
        throw new Error(`Anthropic API error: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    return data.content[0].text;
}

// Google Gemini API call
async function callGeminiAPI(modelName, prompt) {
    const apiKey = process.env.GEMINI_API_KEY;
    const apiUrl = process.env.GEMINI_API_URL || "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent";
    
    if (!apiKey) {
        throw new Error("GEMINI_API_KEY not found in environment variables");
    }
    
    const response = await fetch(`${apiUrl}?key=${apiKey}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            contents: [{
                parts: [{ text: prompt }]
            }],
            generationConfig: {
                temperature: 0.2,
                maxOutputTokens: 4000
            }
        })
    });
    
    if (!response.ok) {
        throw new Error(`Gemini API error: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    return data.candidates[0].content.parts[0].text;
}
