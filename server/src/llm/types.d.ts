export type Message = {
    role: "system" | "user" | "assistant";
    content: string;
};
export type LLMEvent = {
    type: "text";
    delta: string;
} | {
    type: "done";
};
export interface LLMProvider {
    chat(messages: Message[]): AsyncIterable<LLMEvent>;
}
//# sourceMappingURL=types.d.ts.map