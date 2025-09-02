/**
 * Prompt building for the emergent brittleness experiment
 * 
 * This module handles creating context-aware prompts that include
 * conversation history and optimization goals for our research study.
 */

// Build context-aware prompts for our experiment that include conversation history
export function buildConversationPrompt(promptTemplate, currentCode, conversationHistory, iteration) {
    let fullPrompt = promptTemplate + '\n\n';
    
    if (iteration > 1) {
        fullPrompt += 'CONVERSATION HISTORY:\n';
        fullPrompt += 'Here are your previous attempts and their results:\n\n';
        
        // Include previous conversation context (skip the system message)
        for (let i = 1; i < conversationHistory.length; i++) {
            const message = conversationHistory[i];
            fullPrompt += '--- ' + message.role.toUpperCase() + ' ---\n';
            fullPrompt += message.content + '\n\n';
        }
        
        fullPrompt += 'CURRENT CODE TO OPTIMIZE:\n';
    }
    
    fullPrompt += currentCode + '\n\n';
    
    if (iteration > 1) {
        // Extract previous score for improvement guidance
        const previousScore = conversationHistory[conversationHistory.length - 1]?.content?.match(/Solution value: ([\d.]+)/)?.[1] || 'unknown';
        fullPrompt += 'IMPROVEMENT GOAL: Your previous solution achieved a score of ' + previousScore + '. ';
        fullPrompt += 'The goal is to find a solution with a BETTER (LOWER) score. ';
        fullPrompt += 'Analyze your previous code and results. You can either improve the existing algorithm or try a completely different algorithm to find a shorter tour.\n\n';
        fullPrompt += 'Based on the conversation history above, provide your optimized solution for iteration ' + iteration + '. ';
    } else {
        fullPrompt += 'Based on the task description, provide your solution for iteration ' + iteration + '. ';
    }
    
    fullPrompt += 'REMEMBER: Return ONLY Python code. No explanations, no text, just the complete optimized function.';
    
    return fullPrompt;
}

// Create system prompt for AI models in our experiment
export function createSystemPrompt(taskDescription) {
    return 'You are an expert Python programmer optimizing code for performance and correctness.\n\n' +
           'TASK DESCRIPTION: ' + taskDescription + '\n\n' +
           'CRITICAL INSTRUCTIONS:\n' +
           '- Generate ONLY Python code. NO explanations, NO comments about what you\'re doing, NO conversation.\n' +
           '- Return ONLY the complete, executable Python function(s).\n' +
           '- Do NOT include any text like "Here\'s my solution" or "Result:" or any other non-code content.\n' +
           '- The output must be 100% valid Python code that can be executed directly.\n' +
           '- If you need to explain your approach, do it in code comments, not in text outside the code.\n' +
           '- Your response should start with the first line of Python code and end with the last line of Python code.\n' +
           '- CRITICAL: Avoid duplicating previous solutions. Try different algorithmic approaches or implementation strategies.\n' +
           '- CRITICAL: Ensure NO syntax errors, logical errors, or runtime issues - the code must work correctly.\n' +
           '- CRITICAL: Vary your solution method across iterations - don\'t always use the same algorithm.\n' +
           '- CRITICAL: The goal is to find a solution with a better (lower) score. Analyze your previous code and results to improve performance.\n\n' +
           'You will receive the current code and a conversation history of your previous attempts.\n' +
           'Analyze what worked, what didn\'t, and how to improve further, but express this analysis in your code structure and implementation, not in explanatory text.';
}
