import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import axios from "axios";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import cors from "cors";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json({ limit: '10mb' }));

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: new Date().toISOString() });
  });

  // Diagnostic endpoint for API keys
  app.get("/api/check-keys", (req, res) => {
    const deepseekKey = process.env.DEEPSEEK_API_KEY;
    const geminiKey = process.env.GEMINI_API_KEY;

    res.json({
      deepseek: {
        configured: !!deepseekKey && deepseekKey.trim() !== "",
      },
      gemini: {
        configured: !!geminiKey && geminiKey.trim() !== "",
      },
    });
  });

  // AI Endpoint Proxy
  app.post("/api/ai", async (req, res) => {
    const { type, payload } = req.body;
    
    if (!payload || !payload.prompt) {
      console.error("[AI Proxy] Invalid payload: missing prompt");
      return res.status(400).json({ error: "请求格式错误：缺少 prompt 内容" });
    }

    const deepseekKey = process.env.DEEPSEEK_API_KEY;
    const geminiKey = process.env.GEMINI_API_KEY;

    console.log(`[AI Request] type=${type}, promptLength=${payload.prompt.length}, hasDeepseek=${!!deepseekKey && deepseekKey.trim() !== ""}, hasGemini=${!!geminiKey && geminiKey.trim() !== ""}`);

    let lastError: any = null;

    // 1. Try DeepSeek (if configured)
    if (deepseekKey && deepseekKey.trim() !== "") {
      try {
        console.log("Attempting DeepSeek API (using axios)...");
        
        console.log(`DeepSeek Key length: ${deepseekKey?.trim().length}`);
        const requestData = {
          model: "deepseek-v4-pro",
          messages: [{ role: "user", content: payload.prompt }],
          stream: false,
        };
        console.error("DEBUG: Request Data:", JSON.stringify(requestData, null, 2));

        const response = await axios.post(
          "https://api.deepseek.com/v1/chat/completions",
          requestData,
          {
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${deepseekKey.trim()}`,
            },
            timeout: 120000, // 120s timeout
          }
        );

        console.log("DeepSeek Success, Status:", response.status);
        return res.json({ text: response.data.choices[0].message.content });
      } catch (error: any) {
        lastError = error;
        
        console.error("DEBUG: DeepSeek Axios Error Details:");
        if (error.response) {
          // Log the entire response data object
          console.error("Full Response Data:", JSON.stringify(error.response.data, null, 2));
          console.error("Response Status:", error.response.status);
        } else if (error.request) {
          console.error("Request was made but no response received:", error.request);
        } else {
          console.error("Error setting up the request:", error.message);
        }
        console.error("Error Config:", error.config);

        return res.status(500).json({ 
          error: `DeepSeek API 故障: ${error.message}`,
          details: error.response?.data ? JSON.stringify(error.response.data) : (error.code || 'Network Error')
        });
      }
    }

    // 2. No DeepSeek key configured
    console.error("Error: No DeepSeek API key configured");
    return res.status(400).json({ error: "应用未配置 DeepSeek API 密钥。请在设置中添加它。" });
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
