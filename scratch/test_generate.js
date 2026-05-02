import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = "AIzaSyCD8qQ_H8GEVBSvjxEQahf656Me71hQyPg";

async function testCurrentUI() {
  console.log("Testing exactly what the UI sends...");
  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel(
      { model: "gemini-1.5-flash" }
    );
    const result = await model.generateContent("hello");
    console.log("UI Test Success!");
  } catch (e) {
    console.error("UI Test Failed:", e.message);
  }
}

async function testGemini3() {
    console.log("\nTesting gemini-3-flash-preview...");
    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel(
        { model: "gemini-3-flash-preview" }
      );
      const result = await model.generateContent("hello");
      console.log("Gemini 3 Success!");
    } catch (e) {
      console.error("Gemini 3 Failed:", e.message);
    }
}

async function runTests() {
    await testCurrentUI();
    await testGemini3();
}

runTests();
