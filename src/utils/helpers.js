/**
 * Helper functions for the emergent brittleness experiment
 * 
 * These utility functions handle common tasks like file operations,
 * path creation, and timing controls for our research study.
 */

import path from "path";
import { PATHS } from "../config/experiment.js";

// Add delay between API calls to respect rate limits
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Clean model names to make them safe for file system usage
export const sanitizeModelName = (modelName) => {
    return modelName.replace(/[\/\\:*?"<>|]/g, '_');
};

// Read file contents with proper error handling
export const readFileContent = async (filePath) => {
    try {
        const fs = await import('fs/promises');
        return await fs.readFile(filePath, "utf-8");
    } catch (error) {
        console.error(`Error reading file ${filePath}:`, error);
        throw error;
    }
};

// Create necessary directories for storing experimental data
export const ensureDirectories = async () => {
    const fs = await import('fs/promises');
    await fs.mkdir(PATHS.RESULTS, { recursive: true });
    await fs.mkdir(PATHS.CACHE, { recursive: true });
};

// Generate timestamp for unique file naming
export const generateTimestamp = () => {
    return new Date().toISOString().replace(/[:.]/g, "-");
};

// Create standardized cache file path for experimental data
export const createCachePath = (modelName, taskId, promptQuality, iteration) => {
    const sanitizedModelName = sanitizeModelName(modelName);
    const cacheKey = `${sanitizedModelName}_task${taskId}_prompt-${promptQuality}_iter${iteration}.json`;
    return path.join(PATHS.CACHE, cacheKey);
};

// Create results file path with timestamp for CSV output
export const createResultsPath = () => {
    const timestamp = generateTimestamp();
    return path.join(PATHS.RESULTS, `results_${timestamp}.csv`);
};






