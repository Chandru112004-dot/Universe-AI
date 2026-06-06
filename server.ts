import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "50mb" }));

// 1. API: Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// 2. API: Server-side streaming chat generation proxy
app.post("/api/chat", async (req, res) => {
  try {
    const { contents, systemInstruction, modelName, userApiKey } = req.body;

    const activeApiKey = userApiKey || process.env.GEMINI_API_KEY;
    if (!activeApiKey) {
      return res.status(500).json({ 
        error: "Gemini API Key is not configured. Please add your key in the Secrets panel or user profile settings." 
      });
    }

    const ai = new GoogleGenAI({
      apiKey: activeApiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });

    // Fall back to a supported standard model
    const targetModel = modelName || "gemini-3.5-flash";

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const responseStream = await ai.models.generateContentStream({
      model: targetModel,
      contents: contents,
      config: {
        systemInstruction: systemInstruction || "You are a professional, highly descriptive and intelligent personal AI Chatbot. Format all output properly with beautiful and structured Markdown. Highlight technical key elements correctly.",
      },
    });

    for await (const chunk of responseStream) {
      const text = chunk.text || "";
      res.write(`data: ${JSON.stringify({ text })}\n\n`);
    }

    res.write("data: [DONE]\n\n");
    res.end();
  } catch (error: any) {
    console.error("Gemini API stream proxy error:", error);
    if (res.headersSent) {
      res.write(`data: ${JSON.stringify({ error: error.message || "Error during chat session generation." })}\n\n`);
      res.end();
    } else {
      res.status(500).json({ error: error.message || "Failed to communicate with AI chat model." });
    }
  }
});

// 3. API: Gemini High-Quality Text-to-Speech synthesis
app.post("/api/tts", async (req, res) => {
  try {
    const { text, voice, userApiKey } = req.body;

    const activeApiKey = userApiKey || process.env.GEMINI_API_KEY;
    if (!activeApiKey) {
      return res.status(500).json({ error: "Gemini API Key is not configured." });
    }

    const ai = new GoogleGenAI({
      apiKey: activeApiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: `Say clearly and pleasantly: ${text}` }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice || "Kore" }, // Options: Core voices e.g. Kore, Zephyr, Puck
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error("No premium speech synthesis stream returned.");
    }

    res.json({ audio: base64Audio });
  } catch (error: any) {
    console.error("Gemini TTS proxy error:", error);
    res.status(500).json({ error: error.message || "Failed to generate professional voice feedback." });
  }
});

// Initialize Vite and server pipeline
async function bootstrap() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // SPA fallback
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is booting. Active and listening on http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error("Sever main thread bootstrap failure:", err);
  process.exit(1);
});
