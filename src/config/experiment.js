/**
 * Experiment configuration for the emergent brittleness study
 * 
 * This file contains all the parameters that control how our experiment runs.
 * These settings match the methodology described in our research paper.
 */

// API endpoints for different providers
export const API_CONFIG = {
    LOCAL_GEMINI: "http://localhost:8099/v1beta/models/",
    OPENROUTER: "http://localhost:8100/api/v1/chat/completions"
};

// Main experiment parameters - matches paper methodology exactly
export const EXPERIMENT_CONFIG = {
    // AI models tested in the paper (3x3x5 factorial design)
    models: ["gemini-2.5-flash-lite", "gemini-2.5-flash", "qwen/qwen-2.5-72b-instruct"],
    
    // Five synthetic algorithmic optimization tasks
    tasks: [1, 2, 3, 4, 5],
    
    // Code quality baseline (always starts with naive implementation)
    codeQualities: ["naive"],
    
    // Three prompt strategies: baseline, persona, expert
    promptQualities: ["baseline", "persona", "expert"],
    
    // Six iterations per model/task/prompt combination (N=6 for statistical power)
    iterations: 6,
    
    // Total experimental runs: 3 × 3 × 5 × 6 = 270
    totalRuns: 270
};

// AI model behavior settings
export const THINKING_CONFIG = {
    temperature: 0.2,              // Controls creativity vs consistency
    enableThinkingLogging: true    // Log detailed AI reasoning process
};

// File system paths
export const PATHS = {
    RESULTS: "results",        // Final CSV results
    TASKS: "tasks",           // Problem definitions and benchmarks
    PROMPTS: "prompts",       // Different prompt strategies
    CACHE: "cache",           // Generated code and conversation history
    TEMP_SOLUTION: "tasks/temp_solution.py"
};

// Rate limiting settings
export const RATE_LIMIT_CONFIG = {
    MIN_INTERVAL: 5000,       // 5 seconds between API calls
    RANDOM_DELAY_MIN: 7000,   // Minimum 7 seconds additional delay
    RANDOM_DELAY_MAX: 12000   // Maximum 12 seconds additional delay
};

// Retry settings
export const RETRY_CONFIG = {
    MAX_RETRIES: 10,          // Maximum attempts per iteration
    MAX_API_RETRIES: 8,       // Maximum API retries for network issues
    BENCHMARK_TIMEOUT: 10000  // 10 seconds for benchmark execution
};






