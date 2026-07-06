import Anthropic from "@anthropic-ai/sdk";

// All gate logic runs on Sonnet 5 (chosen for cost — this tool is used daily).
// Structured JSON output via output_config.format so every gate response is
// machine-parseable. Prompt templates live in lib/prompts/ — that's the
// pedagogy; this file is just plumbing.

export const GATE_MODEL = "claude-sonnet-5";

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!client) {
    if (!process.env.ANTHROPIC_API_KEY) {
      throw new Error(
        "ANTHROPIC_API_KEY is not set. Add it to .env.local (see .env.local.example)."
      );
    }
    client = new Anthropic();
  }
  return client;
}

export interface GateCallOptions {
  system: string;
  userMessage: string;
  /** JSON schema the response must conform to (additionalProperties: false required on objects). */
  schema: Record<string, unknown>;
  maxTokens?: number;
}

/** Call the gate model and parse its structured JSON response. */
export async function callGate<T>(opts: GateCallOptions): Promise<T> {
  const anthropic = getClient();
  const response = await anthropic.messages.create({
    model: GATE_MODEL,
    max_tokens: opts.maxTokens ?? 4096,
    // Medium effort: Sonnet 5 at medium ≈ Sonnet 4.6 at high — plenty for
    // grading/comparison work, keeps the tool snappy and cheap.
    output_config: {
      effort: "medium",
      format: {
        type: "json_schema",
        schema: opts.schema,
      },
    },
    system: opts.system,
    messages: [{ role: "user", content: opts.userMessage }],
  });

  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
  return JSON.parse(text) as T;
}

/** Free-form markdown call (clarify panel, briefings, walkthroughs). */
export async function callText(opts: {
  system: string;
  userMessage: string;
  maxTokens?: number;
  effort?: "low" | "medium" | "high";
}): Promise<string> {
  const anthropic = getClient();
  const response = await anthropic.messages.create({
    model: GATE_MODEL,
    max_tokens: opts.maxTokens ?? 2048,
    output_config: { effort: opts.effort ?? "low" },
    system: opts.system,
    messages: [{ role: "user", content: opts.userMessage }],
  });
  return response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
}

/** Free-form call for the clarifying-question side panel. */
export async function callClarify(opts: {
  system: string;
  userMessage: string;
}): Promise<string> {
  return callText(opts);
}
