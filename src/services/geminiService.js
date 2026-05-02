import { GoogleGenerativeAI } from "@google/generative-ai";

// API key helper
const getApiKey = () => {
  const storedKey = localStorage.getItem('geminiKey');
  if (storedKey && storedKey !== "AIzaSyCD8qQ_H8GEVBSvjxEQahf656Me71hQyPg") return storedKey;
  return "AIzaSyCD8qQ_H8GEVBSvjxEQahf656Me71hQyPg"; 
};

// Initialize GenerativeModel lazily or update as needed
const getModel = () => {
  const apiKey = getApiKey();
  // We prioritize gemini-3-flash-preview for the highest-speed cutting-edge AI notes
  let storedModel = localStorage.getItem('geminiModel');
  
  // Force upgrade older or incompatible models to the working Gemini 3 preview
  if (!storedModel || storedModel === "gemini-pro" || storedModel === "gemini-1.5-flash") {
    storedModel = "gemini-3-flash-preview";
  }
  
  const modelToUse = storedModel;
  
  console.log(`🚀 PLANNER AI: Initializing Gemini with model: ${modelToUse}`);
  
  const genAI = new GoogleGenerativeAI(apiKey);
  // Do NOT restrict to v1, because experimental/preview models only live on v1beta
  return genAI.getGenerativeModel(
    { 
      model: modelToUse,
      generationConfig: {
        temperature: 1,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 8192,
      }
    }
  );
};

export class GeminiService {
  constructor() {
    this.chat = null;
  }

  async initChat() {
    // Re-initialize every time to ensure settings (key/model) are up to date
    const model = getModel();
    this.chat = model.startChat({
      history: [],
    });
  }

  async sendMessage(text) {
    try {
      // Re-init session for each message to pick up setting changes
      await this.initChat();
      const result = await this.chat.sendMessage(text);
      const response = await result.response;
      return response.text();
    } catch (error) {
      console.error("Gemini API Error details:", error);
      // Provide more specific error feedback if possible
      const errorMessage = error.message || "Unknown error";
      throw new Error(`AI Core connection failed: ${errorMessage}. Please retry.`);
    }
  }
}

export const geminiService = new GeminiService();
