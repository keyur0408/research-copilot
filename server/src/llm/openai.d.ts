import type { LLMProvider, LLMEvent, Message } from "./types.js";
export declare class OpenAIProvider implements LLMProvider {
    private model;
    private client;
    constructor(model?: string);
    chat(messages: Message[]): AsyncIterable<LLMEvent>;
}
//# sourceMappingURL=openai.d.ts.map