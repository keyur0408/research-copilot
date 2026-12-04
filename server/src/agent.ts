import type { LLMProvider, Message, ToolCall } from "./llm/types.js";
import { toolDefs, runTool } from "./tools/registry.js";

export type AgentEvent =
  | { type: "text"; delta: string }
  | { type: "tool_called"; id: string; name: string; args: string }
  | { type: "tool_result"; id: string; name: string; result: string }
  | { type: "error"; message: string }
  | { type: "done" };

const MAX_STEPS = 5;

const SYSTEM_PROMPT =
  "You are Research Copilot, a helpful assistant. Use tools when they help. " +
  "If you have no tool for something, say so honestly instead of guessing.";

export async function* runAgent(
  llm: LLMProvider,
  history: Message[]
): AsyncIterable<AgentEvent> {
  const messages: Message[] = [{ role: "system", content: SYSTEM_PROMPT }, ...history];

  for (let step = 0; step < MAX_STEPS; step++) {
    let text = "";
    let calls: ToolCall[] = [];

    for await (const ev of llm.chat(messages, toolDefs)) {
      if (ev.type === "text") {
        text += ev.delta;
        yield ev;
      }
      if (ev.type === "tool_calls") calls = ev.calls;
    }

    if (calls.length === 0) {
      yield { type: "done" };
      return;
    }

    messages.push({ role: "assistant", content: text, toolCalls: calls });

    for (const call of calls) {
      yield { type: "tool_called", id: call.id, name: call.name, args: call.arguments };
      const result = await runTool(call.name, call.arguments);
      yield { type: "tool_result", id: call.id, name: call.name, result };
      messages.push({ role: "tool", toolCallId: call.id, content: result });
    }
  }

  yield { type: "error", message: "Stopped: too many tool steps." };
}