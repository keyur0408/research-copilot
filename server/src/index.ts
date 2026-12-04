import "dotenv/config";
import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { OpenAIProvider } from "./llm/openai.js";
import { runAgent } from "./agent.js";
import type { Message } from "./llm/types.js";

const app = express();
app.set("trust proxy", 1); // needed behind Render's proxy
app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? "*" }));
app.use(express.json({ limit: "50kb" }));

// Protects your $5: max 10 chat requests per minute per IP
app.use("/chat", rateLimit({ windowMs: 60_000, limit: 10 }));

const llm = new OpenAIProvider();

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/chat", async (req, res) => {
  const raw = req.body.messages;

  if (!Array.isArray(raw) || raw.length === 0) {
    res.status(400).json({ error: "messages required" });
    return;
  }

  // Only accept plain user/assistant text from the client
  const history: Message[] = raw
    .filter(
      (m: any) =>
        (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string"
    )
    .slice(-20)
    .map((m: any) => ({ role: m.role, content: m.content }));

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  try {
    for await (const event of runAgent(llm, history)) {
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    }
  } catch (err) {
    console.error(err);
    res.write(`data: ${JSON.stringify({ type: "error", message: "Agent failed" })}\n\n`);
  } finally {
    res.end();
  }
});

const port = process.env.PORT ?? 3001;
app.listen(port, () => console.log(`Server running on port ${port}`));