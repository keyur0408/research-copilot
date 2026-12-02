import OpenAI from "openai";
import type { LLMProvider, LLMEvent, Message } from "./types.js";

export class OpenAIProvider implements LLMProvider {
  private client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  constructor(private model = "gpt-4o-mini") {}

  async *chat(messages: Message[]): AsyncIterable<LLMEvent> {
    const stream = await this.client.chat.completions.create({
      model: this.model,
      messages,
      stream: true,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) yield { type: "text", delta };
    }
    yield { type: "done" };
  }
}