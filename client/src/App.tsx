import { useEffect, useRef, useState } from "react";

type ToolStep = { id: string; name: string; args: string; result?: string };
type Message = {
  role: "user" | "assistant";
  content: string;
  tools?: ToolStep[];
};

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function updateLast(fn: (m: Message) => Message) {
    setMessages((prev) => {
      const copy = [...prev];
      copy[copy.length - 1] = fn(copy[copy.length - 1]);
      return copy;
    });
  }

  async function send() {
    const text = input.trim();
    if (!text || loading) return;

    const history: Message[] = [...messages, { role: "user", content: text }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history.map(({ role, content }) => ({ role, content })),
        }),
      });
      if (!res.ok || !res.body) throw new Error("Request failed");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop() ?? "";

        for (const part of parts) {
          if (!part.startsWith("data: ")) continue;
          const ev = JSON.parse(part.slice(6));

          if (ev.type === "text") {
            updateLast((m) => ({ ...m, content: m.content + ev.delta }));
          } else if (ev.type === "tool_called") {
            updateLast((m) => ({
              ...m,
              tools: [...(m.tools ?? []), { id: ev.id, name: ev.name, args: ev.args }],
            }));
          } else if (ev.type === "tool_result") {
            updateLast((m) => ({
              ...m,
              tools: (m.tools ?? []).map((t) =>
                t.id === ev.id ? { ...t, result: ev.result } : t
              ),
            }));
          } else if (ev.type === "error") {
            updateLast((m) => ({ ...m, content: m.content + `\n[${ev.message}]` }));
          }
        }
      }
    } catch {
      updateLast((m) => ({
        ...m,
        content: m.content + "[Could not reach the server. Is it running?]",
      }));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-screen flex-col bg-gray-50">
      <header className="border-b bg-white px-6 py-4">
        <h1 className="text-lg font-semibold">Research Copilot</h1>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-6">
        <div className="mx-auto flex max-w-3xl flex-col gap-4">
          {messages.length === 0 && (
            <p className="mt-20 text-center text-gray-400">
              Try: "What time is it in Tokyo?"
            </p>
          )}

          {messages.map((m, i) => {
            const isLast = i === messages.length - 1;
            return (
              <div
                key={i}
                className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2 ${
                  m.role === "user"
                    ? "self-end bg-blue-600 text-white"
                    : "self-start border bg-white text-gray-900"
                }`}
              >
                {m.tools?.map((t) => (
                  <div
                    key={t.id}
                    className="mb-2 rounded-lg bg-gray-100 px-3 py-2 font-mono text-xs text-gray-600"
                  >
                    <div>🔧 {t.name}({t.args})</div>
                    <div className="mt-1 text-gray-500">
                      {t.result ? `→ ${t.result}` : "running..."}
                    </div>
                  </div>
                ))}
                {m.content ||
                  (loading && isLast && !m.tools?.length ? "..." : "")}
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>
      </main>

      <footer className="border-t bg-white px-4 py-4">
        <div className="mx-auto flex max-w-3xl gap-2">
          <input
            className="flex-1 rounded-xl border px-4 py-2 outline-none focus:border-blue-500"
            placeholder="Type your message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            disabled={loading}
          />
          <button
            onClick={send}
            disabled={loading || !input.trim()}
            className="rounded-xl bg-blue-600 px-5 py-2 text-white disabled:opacity-50"
          >
            Send
          </button>
        </div>
      </footer>
    </div>
  );
}