
import { GoogleGenAI } from "@google/genai";

const MODEL_NAME = 'gemini-3-pro-preview';

export const analyzeHistory = async (summaryText: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `
    I am providing a summary of my ChatGPT chat history. 
    Please analyze this data and provide:
    1. A high-level overview of the main themes and topics I discuss.
    2. Any notable projects, coding tasks, or creative writing recurring patterns.
    3. Suggestions on how I can better organize my thoughts or queries based on my patterns.
    
    Here is the history snippet:
    ${summaryText}
  `;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingBudget: 4000 }
      }
    });
    return response.text;
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    throw error;
  }
};

export const chatWithHistory = async (historyContext: string, userMessage: string, chatHistory: {role: string, content: string}[]) => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // Construct alternating contents for multi-turn chat.
    // Ensure roles are strictly 'user' or 'model'.
    const contents = [
        ...chatHistory.map(h => ({
            role: (h.role === 'ai' ? 'model' : 'user') as 'user' | 'model',
            parts: [{ text: h.content }]
        })),
        {
            role: 'user' as const,
            parts: [{ text: userMessage }]
        }
    ];

    // Use systemInstruction for providing instructions and large context blocks.
    const systemInstruction = `You are an expert analyst of my personal ChatGPT history. 
            Here is a context of my past conversations to help you answer:
            ---
            ${historyContext}
            ---
            Based on this, please answer the user's question.`;

    try {
        const response = await ai.models.generateContent({
            model: MODEL_NAME,
            contents: contents,
            config: {
                systemInstruction
            }
        });
        return response.text;
    } catch (error) {
        console.error("Gemini Chat Error:", error);
        throw error;
    }
};
