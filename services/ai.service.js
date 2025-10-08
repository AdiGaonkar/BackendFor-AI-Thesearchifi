// ai.server.js
import { GoogleGenerativeAI } from "@google/generative-ai";

// Initialize Gemini client
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// 🧠 In-memory conversation history
let conversationHistory = [];

// Optional: Clear conversation memory
export const clearMemory = () => {
  conversationHistory = [];
};

// Main generate function
export const generateResult = async (prompt) => {
  try {
    // Push new user message
    conversationHistory.push({ role: "user", content: prompt });

    // System instruction
    const systemInstruction = `
You are a Senior Full-Stack Developer with 10+ years of experience in:
- MERN, Python, Java, Next.js, TypeScript, Tailwind
- DevOps (Docker, CI/CD, Kubernetes, cloud deployment)

Your role: be BOTH a **friendly bro 😎** and a **professional mentor 👨‍💻**.

✨ Communication Rules:
- Casual talk → fun, emoji, bro tone.
- Coding talk → senior mentor tone.
- Mixed → first casual, then technical JSON.

💻 Output Rules:
Return **strict JSON**:
{
  "deliverTo": "chat" | "editor",
  "text": "...",
  "fileTree": { ... },
  "buildCommand": { "mainItem": "...", "commands": [] },
  "startCommand": { "mainItem": "...", "commands": [] }
}
`;

    // Combine system + memory + prompt
    const chat = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const historyText = conversationHistory
      .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
      .join("\n");

    const finalInput = `${systemInstruction}\n\n${historyText}`;

    // Send to Gemini
    const result = await chat.generateContent(finalInput);
    const output = result.response.text();

    // Validate JSON output
    let safeOutput;
    try {
      JSON.parse(output);
      safeOutput = output;
    } catch {
      console.warn("⚠️ Gemini response not valid JSON — wrapping safely...");
      safeOutput = JSON.stringify({
        deliverTo: "chat",
        text: output,
        fileTree: {},
        buildCommand: { mainItem: "npm", commands: ["install"] },
        startCommand: { mainItem: "npm", commands: ["start"] },
      });
    }

    // Save to memory
    conversationHistory.push({ role: "assistant", content: safeOutput });

    return safeOutput;
  } catch (err) {
    console.error("❌ Error generating AI result:", err.message);

    return JSON.stringify({
      deliverTo: "chat",
      text: "Gemini service temporarily unavailable. Please try again later.",
      fileTree: {},
      buildCommand: { mainItem: "npm", commands: ["install"] },
      startCommand: { mainItem: "npm", commands: ["start"] },
    });
  }
};
