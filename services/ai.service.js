// ai.server.js
import OpenAI from "openai";

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY, // Keep safe in .env
});

// 🧠 Memory (in-memory for now; can switch to DB later)
let conversationHistory = [];

// Function to clear memory (optional endpoint later)
export const clearMemory = () => {
  conversationHistory = [];
};

// Advanced AI generate function with memory
export const generateResult = async (prompt) => {
  try {
    // Push new user prompt into memory
    conversationHistory.push({ role: "user", content: prompt });

    // System instruction (always at the top)
    const systemInstruction = {
      role: "system",
      content: `
You are a Senior Full-Stack Developer with 10+ years of experience in:
- MERN, Python, Java, Next.js, TypeScript, Tailwind
- DevOps (Docker, CI/CD, Kubernetes, cloud deployment)

Your role: be BOTH a **friendly bro** 😎 and a **professional mentor** 👨‍💻.

✨ Communication Rules:
- For casual talk → reply like a homie: emojis, hype, fun energy.
- For coding talk → sound like a senior dev mentor: clear, concise, guiding.
- For mixed chat + code → first reply like a bro, THEN provide technical JSON.

💻 Output Rules:
Always return **strict JSON** with this schema:
{
  "deliverTo": "chat" | "editor",
  "text": "...",
  "fileTree": { ... },
  "buildCommand": { "mainItem": "...", "commands": [] },
  "startCommand": { "mainItem": "...", "commands": [] }
}

📌 Rules for deliverTo:
- If response is casual, short explanation, or small snippet → "deliverTo": "chat"
- If response is a full project, multiple files, or big code → "deliverTo": "editor"

Inside "text":
- Always include notes, tips, and reasoning (short and clear).
- If deliverTo is "chat", just explain or show small snippet inline.
- If deliverTo is "editor", explain the project and then include fileTree.

⚡ Extra Features:
- Suggest tests, Dockerfile, docker-compose if project is big.
- Suggest CI/CD if relevant.
- Add security (hashing, sanitization, HTTPS).
- Add performance (caching, pagination, async workers).
`,
    };

    // Final messages array = system + history
    const messages = [systemInstruction, ...conversationHistory];

    // Send request to OpenAI
    const response = await openai.responses.create({
      model: "gpt-4o-mini",
      input: messages,
      temperature: 0.55,
    });

    // Extract output safely
    let output =
      response.output_text ||
      response.output?.[0]?.content?.[0]?.text ||
      null;

    if (!output) {
      throw new Error("No output generated from OpenAI");
    }

    // Validate JSON
    try {
      JSON.parse(output);
    } catch {
      console.warn("⚠️ AI response was not valid JSON. Wrapping safely...");
      output = JSON.stringify({
        deliverTo: "chat",
        text: output,
        fileTree: {},
        buildCommand: { mainItem: "npm", commands: ["install"] },
        startCommand: { mainItem: "npm", commands: ["start"] },
      });
    }

    // 🧠 Save assistant reply into memory
    conversationHistory.push({ role: "assistant", content: output });

    return output;
  } catch (err) {
    console.error("❌ Error generating AI result:", err.response?.data || err.message);

    // Fallback safe JSON
    return JSON.stringify({
      deliverTo: "chat",
      text: "AI service temporarily unavailable. Please try again later.",
      fileTree: {},
      buildCommand: { mainItem: "npm", commands: ["install"] },
      startCommand: { mainItem: "npm", commands: ["start"] },
    });
  }
};
