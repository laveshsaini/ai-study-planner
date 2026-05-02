import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = "AIzaSyCD8qQ_H8GEVBSvjxEQahf656Me71hQyPg";
const genAI = new GoogleGenerativeAI(apiKey);

async function listModels() {
  console.log("Listing available models...");
  try {
    const listUrl = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
    const res = await fetch(listUrl);
    const data = await res.json();
    console.log("Models:", data.models.map(m => m.name).join("\n"));
  } catch (e) {
    console.error("Failed:", e.message);
  }
}

listModels();
