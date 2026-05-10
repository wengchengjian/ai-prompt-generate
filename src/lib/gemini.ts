/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

const GEN_MODEL = "gemini-3.1-pro-preview";
const TEST_MODEL = "gemini-3-flash-preview";

export interface PromptVariation {
  text: string;
  score: number;
  explanation: string;
}

export async function generatePrompts(scenario: string, userIntent: string, lang: string = 'en'): Promise<{ variations: PromptVariation[] }> {
  const langInstruction = lang === 'zh' ? 'Simplified Chinese' : 'English';
  const systemInstruction = `You are a world-class prompt engineer. Your task is to transform a simple user idea into a highly effective AI prompt. 
  The user is working in the context of: ${scenario}.
  
  CRITICAL: You MUST write the prompt variations, scoring explanations, and all output in ${langInstruction}.
  
  Provide exactly TWO distinct variations of the prompt. For each variation, provide:
  1. The prompt text.
  2. A "preliminary score" (0-100) based on expected effectiveness, clarity, and depth.
  3. A brief explanation of the strategy used.
  
  Return the result in JSON format with a "variations" array of objects.`;

  const response = await ai.models.generateContent({
    model: GEN_MODEL,
    contents: userIntent,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          variations: {
            type: Type.ARRAY,
            items: { 
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING },
                score: { type: Type.NUMBER },
                explanation: { type: Type.STRING }
              },
              required: ["text", "score", "explanation"]
            },
          }
        },
        required: ["variations"]
      }
    }
  });

  try {
    return JSON.parse(response.text || '{"variations": []}');
  } catch (e) {
    console.error("Failed to parse variations JSON", e);
    return { variations: [] };
  }
}

export async function testPrompt(prompt: string, lang: string = 'en', testContext?: string): Promise<string> {
  const langInstruction = lang === 'zh' ? 'Simplified Chinese' : 'English';
  const systemInstruction = `Simulate an AI response to the following prompt. 
  Show exactly how a high-quality model would respond to these specific instructions. 
  Keep the simulation concise but illustrative.
  CRITICAL: The simulated response MUST be in ${langInstruction} unless the prompt explicitly asks for another language.`;
  
  let contents = `User Prompt to simulate:\n---\n${prompt}\n---`;
  if (testContext && testContext.trim()) {
    contents += `\n\nUser Input / Context provided for this test:\n---\n${testContext}\n---`;
  }
  
  const response = await ai.models.generateContent({
    model: TEST_MODEL,
    contents,
    config: { systemInstruction }
  });
  return response.text || "No response received.";
}

export async function getOptimizationSuggestions(prompt: string, lang: string = 'en'): Promise<string[]> {
  const langInstruction = lang === 'zh' ? 'Simplified Chinese' : 'English';
  const systemInstruction = `Analyze the following AI prompt for weaknesses and suggest 3 concrete ways to improve it. 
  CRITICAL: You MUST write your suggestions in ${langInstruction}.
  Focus on:
  1. Clarity and Context
  2. Constraints and Formatting
  3. Advanced techniques (Few-shot, Persona, Step-by-step)
  
  Return exactly 3 suggestions as a JSON array of strings.`;

  const response = await ai.models.generateContent({
    model: GEN_MODEL,
    contents: prompt,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: { type: Type.STRING }
      }
    }
  });

  try {
    return JSON.parse(response.text || "[]");
  } catch (e) {
    console.error("Failed to parse suggestions JSON", e);
    return [];
  }
}

export async function refinePrompt(originalPrompt: string, feedback: string, lang: string = 'en'): Promise<PromptVariation[]> {
  const langInstruction = lang === 'zh' ? 'Simplified Chinese' : 'English';
  const systemInstruction = `You are an expert prompt engineer. Improve the given prompt based on the user's feedback.
  CRITICAL: You MUST write the refined prompt, score explanation, and all output in ${langInstruction}.
  
  Generate exactly ONE new "Challenger" variation that builds upon the strengths of the original but addresses the feedback.
  For the variation, provide:
  1. The prompt text.
  2. A "preliminary score" (0-100) based on how well it addresses the feedback.
  3. A brief explanation of the refinement strategy.
  
  Return the result in JSON format with a "variations" array of objects (containing just this single object).`;

  const response = await ai.models.generateContent({
    model: GEN_MODEL,
    contents: `Original Prompt: ${originalPrompt}\nFeedback: ${feedback}`,
    config: { 
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          variations: {
            type: Type.ARRAY,
            items: { 
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING },
                score: { type: Type.NUMBER },
                explanation: { type: Type.STRING }
              },
              required: ["text", "score", "explanation"]
            },
          }
        },
        required: ["variations"]
      }
    }
  });

  try {
    const data = JSON.parse(response.text || '{"variations": []}');
    return data.variations;
  } catch (e) {
    console.error("Failed to parse refinement JSON", e);
    return [];
  }
}

export async function translatePrompt(text: string, targetLang: 'en' | 'zh'): Promise<string> {
  const systemInstruction = `You are a professional translator. Translate the provided text into ${targetLang === 'en' ? 'English' : 'Chinese'}. 
  Maintain the original tone and technical structure of the prompt. Return ONLY the translated text.`;

  const response = await ai.models.generateContent({
    model: TEST_MODEL,
    contents: text,
    config: { systemInstruction }
  });

  return response.text?.trim() || text;
}

