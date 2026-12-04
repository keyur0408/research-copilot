import OpenAI from "openai";
export class OpenAIProvider {
    model;
    client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    constructor(model = "gpt-4o-mini") {
        this.model = model;
    }
    async *chat(messages) {
        const stream = await this.client.chat.completions.create({
            model: this.model,
            messages,
            stream: true,
        });
        for await (const chunk of stream) {
            const delta = chunk.choices[0]?.delta?.content;
            if (delta)
                yield { type: "text", delta };
        }
        yield { type: "done" };
    }
}
//# sourceMappingURL=openai.js.map