import type { ToolDef } from "../llm/types.js";

type Tool = ToolDef & { run: (args: any) => Promise<string> };

const tools: Tool[] = [
  {
    name: "get_current_time",
    description:
      "Get the current date and time. Use when the user asks what time or date it is.",
    parameters: {
      type: "object",
      properties: {
        timezone: {
          type: "string",
          description: "IANA timezone, e.g. Asia/Kolkata or America/New_York. Optional.",
        },
      },
      required: [],
    },
    run: async ({ timezone }) =>
      new Date().toLocaleString("en-US", {
        timeZone: timezone || "UTC",
        dateStyle: "full",
        timeStyle: "long",
      }),
  },
];

export const toolDefs: ToolDef[] = tools.map(({ run, ...def }) => def);

export async function runTool(name: string, argsJson: string): Promise<string> {
  const tool = tools.find((t) => t.name === name);
  if (!tool) return `Error: unknown tool "${name}"`;
  try {
    const args = argsJson ? JSON.parse(argsJson) : {};
    return await tool.run(args);
  } catch (err) {
    return `Error running ${name}: ${(err as Error).message}`;
  }
}