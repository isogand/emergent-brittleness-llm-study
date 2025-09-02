/**
 * Data management for the emergent brittleness experiment
 * 
 * This module handles saving and loading experimental data, including
 * cache files, conversation history, and CSV results for our research study.
 */

import { writeToPath } from 'fast-csv';
import { PATHS } from "../config/experiment.js";
import path from "path";

// Load task descriptions and metadata for our experiment
export async function loadTaskMetadata() {
    try {
        const fs = await import('fs/promises');
        const metadataPath = path.join(PATHS.TASKS, "task_metadata.json");
        const metadataContent = await fs.readFile(metadataPath, "utf-8");
        return JSON.parse(metadataContent);
    } catch (error) {
        console.error("Error loading task metadata:", error);
        throw error;
    }
}

// Save experiment data to cache
export async function saveToCache(cacheFilePath, data) {
    try {
        const fs = await import('fs/promises');
        await fs.writeFile(cacheFilePath, JSON.stringify(data, null, 2));
        return true;
    } catch (error) {
        console.error("Error saving to cache:", error);
        return false;
    }
}

// Load experiment data from cache
export async function loadFromCache(cacheFilePath) {
    try {
        const fs = await import('fs/promises');
        const content = await fs.readFile(cacheFilePath, "utf-8");
        return JSON.parse(content);
    } catch (error) {
        return null; // Cache miss
    }
}

// Save conversation history separately
export async function saveConversationHistory(historyPath, conversationHistory) {
    try {
        const fs = await import('fs/promises');
        await fs.writeFile(historyPath, JSON.stringify(conversationHistory, null, 2));
        return true;
    } catch (error) {
        console.error("Error saving conversation history:", error);
        return false;
    }
}

// Save generated code separately
export async function saveGeneratedCode(codePath, code) {
    try {
        const fs = await import('fs/promises');
        await fs.writeFile(codePath, code);
        return true;
    } catch (error) {
        console.error("Error saving generated code:", error);
        return false;
    }
}

// Write CSV results
export async function writeCSVResults(resultsFilePath, records, csvHeaders) {
    try {
        await writeToPath(resultsFilePath, records, { headers: csvHeaders });
        console.log(`CSV written successfully to ${resultsFilePath}`);
        return true;
    } catch (error) {
        console.error(`Error writing CSV: ${error.message}`);
        return false;
    }
}

// Create CSV record for successful generation
export function createSuccessRecord(modelName, taskId, codeQuality, promptQuality, iteration, benchmarkResult, errorType) {
    return {
        model: modelName,
        task_id: taskId,
        code_quality: codeQuality,
        prompt_quality: promptQuality,
        iteration: iteration,
        is_correct: benchmarkResult.correct ? 1 : 0,
        execution_time: benchmarkResult.execution_time,
        solution_value: benchmarkResult.solution_value,
        error: benchmarkResult.correct ? '' : benchmarkResult.error || 'Algorithm produced wrong output',
        error_type: benchmarkResult.correct ? '' : errorType || 'wrong_algorithm'
    };
}

// Create CSV record for complete failure
export function createFailureRecord(modelName, taskId, codeQuality, promptQuality, iteration, benchmarkResult, errorType) {
    return {
        model: modelName,
        task_id: taskId,
        code_quality: codeQuality,
        prompt_quality: promptQuality,
        iteration: iteration,
        is_correct: 0,
        execution_time: null,
        solution_value: null,
        error: benchmarkResult.error || 'No code generated',
        error_type: errorType || 'generation_failed'
    };
}

// Create CSV record for experiment stopped
export function createStoppedRecord(modelName, taskId, codeQuality, promptQuality, iteration) {
    return {
        model: modelName,
        task_id: taskId,
        code_quality: codeQuality,
        prompt_quality: promptQuality,
        iteration: iteration,
        is_correct: 0,
        execution_time: null,
        solution_value: null,
        error: `Experiment stopped due to failed dependency on previous iteration`,
        error_type: 'experiment_stopped'
    };
}
