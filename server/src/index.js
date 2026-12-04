import "dotenv/config";
import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { OpenAIProvider } from "./llm/openai.js";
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
    const messages = req.body.messages ?? [];
    if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: "messages required" });
        return;
    }
    const recent = messages.slice(-20); // cap history to limit cost
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();
    try {
        for await (const event of llm.chat(recent)) {
            res.write(`data: ${JSON.stringify(event)}\n\n`);
        }
    }
    catch (err) {
        console.error(err);
        res.write(`data: ${JSON.stringify({ type: "error", message: "LLM request failed" })}\n\n`);
    }
    finally {
        res.end();
    }
});
const port = process.env.PORT ?? 3001;
app.listen(port, () => console.log(`Server running on port ${port}`));
//# sourceMappingURL=index.js.map