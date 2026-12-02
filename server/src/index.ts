import "dotenv/config";
import express from "express";
import cors from "cors";
import { OpenAIProvider } from "./llm/openai.js";
import type { Message } from "./llm/types.js";

const app = express();
app.use(cors());
app.use(express.json({ limit: "50kb" }));

const llm = new OpenAIProvider();

app.post("/chat", async (req, res) => {
  const messages: Message[] = req.body.messages ?? [];

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  try {
    for await (const event of llm.chat(messages)) {
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    }
  } catch (err) {
    console.error(err);
    res.write(`data: ${JSON.stringify({ type: "error", message: "LLM request failed" })}\n\n`);
  } finally {
    res.end();
  }
});

app.listen(process.env.PORT ?? 3001, () =>
  console.log(`Server running on http://localhost:${process.env.PORT ?? 3001}`)
);