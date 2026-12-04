import OpenAI from "openai";
import type { LLMProvider, LLMEvent, Message, ToolDef, ToolCall } from "./types.js";

type OAIMessage = OpenAI.Chat.Completions.ChatCompletionMessageParam;

function toOpenAI(m: Message): OAIMessage {
  if (m.role === "tool") {
    return { role: "tool", tool_call_id: m.toolCallId, content: m.content };
  }
  if (m.role === "assistant" && m.toolCalls?.length) {
    return {
      role: "assistant",
      content: m.content || null,
      tool_calls: m.toolCalls.map((c) => ({
        id: c.id,
        type: "function" as const,
        function: { name: c.name, arguments: c.arguments },
      })),
    };
  }
  return { role: m.role, content: m.content } as OAIMessage;
}

export class OpenAIProvider implements LLMProvider {
  private client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  constructor(private model = "gpt-4o-mini") {}

  async *chat(messages: Message[], tools?: ToolDef[]): AsyncIterable<LLMEvent> {
    const stream = await this.client.chat.completions.create({
      model: this.model,
      messages: messages.map(toOpenAI),
      tools: tools?.length
        ? tools.map((t) => ({
            type: "function" as const,
            function: {
              name: t.name,
              description: t.description,
              parameters: t.parameters,
            },
          }))
        : undefined,
      stream: true,
    });

    const calls: Record<number, ToolCall> = {};

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta;
      if (delta?.content) yield { type: "text", delta: delta.content };

      for (const tc of delta?.tool_calls ?? []) {
        const c = (calls[tc.index] ??= { id: "", name: "", arguments: "" });
        if (tc.id) c.id = tc.id;
        if (tc.function?.name) c.name += tc.function.name;
        if (tc.function?.arguments) c.arguments += tc.function.arguments;
      }
    }

    const list = Object.values(calls);
    if (list.length) yield { type: "tool_calls", calls: list };
    yield { type: "done" };
  }
}