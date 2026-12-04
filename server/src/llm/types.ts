export type ToolCall = { id: string; name: string; arguments: string };

export type Message =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string; toolCalls?: ToolCall[] }
  | { role: "tool"; toolCallId: string; content: string };

export type ToolDef = {
  name: string;
  description: string;
  parameters: Record<string, unknown>; // JSON schema
};

export type LLMEvent =
  | { type: "text"; delta: string }
  | { type: "tool_calls"; calls: ToolCall[] }
  | { type: "done" };

export interface LLMProvider {
  chat(messages: Message[], tools?: ToolDef[]): AsyncIterable<LLMEvent>;
}