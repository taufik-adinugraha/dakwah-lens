/**
 * Claude for the web app's model calls (2026-11-26).
 *
 * Gemini's prepaid credit ran out around 2026-07-27 (last trending_filter row in usage_events),
 * so every Gemini call since has failed into its fallback: cosine order instead of rerank, the
 * raw query instead of the expanded one, and regex-only moderation. The owner chose to move these
 * jobs to Claude on a key of the web's own (`ANTHROPIC_API_KEY`), never the nightly labelling key,
 * so web traffic cannot drain it.
 *
 * What is left of them is small (query expansion on /kitab, comment moderation): Claude Haiku 5.5,
 * low effort, thinking off, because they sit in a search or form round-trip. The writing jobs on
 * Claude Sonnet 5.5 went with the custom briefings and the Flyer Builder (2026-12-26). No
 * temperature is sent: the model rejects a non-default one.
 */
import Anthropic from "@anthropic-ai/sdk";

import { recordUsage } from "@/lib/usage-log";

export const CLAUDE_SMALL_MODEL = "claude-haiku-5-5";

/** Thrown when the key is missing, so callers can say "not configured" instead of "failed". */
export class ClaudeUnavailableError extends Error {
  constructor() {
    super("ANTHROPIC_API_KEY is not configured.");
    this.name = "ClaudeUnavailableError";
  }
}

export function claudeConfigured(): boolean {
  return !!process.env.ANTHROPIC_API_KEY;
}

let _client: Anthropic | null = null;
function client(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) throw new ClaudeUnavailableError();
  // One retry: these calls sit in a request a person is waiting on.
  return (_client ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, maxRetries: 1 }));
}

export type ClaudeCall = {
  /** usage_events.operation, e.g. "kitab_query_expand". */
  operation: string;
  model: string;
  system?: string;
  prompt: string;
  maxTokens: number;
  /** Small jobs pass "low"; omitted means the model's default. */
  effort?: "low" | "medium" | "high";
  /** Small jobs turn thinking off (allowed on Haiku 5.5 at effort high or below). */
  noThinking?: boolean;
  /** Per-request timeout. */
  timeoutMs?: number;
};

export type ClaudeResult = { text: string; tokensIn: number | null; tokensOut: number | null };

/** One call. Throws on a missing key, an API error, a refusal or a cut-off reply; every caller
 *  keeps its own fallback for that. Usage is recorded either way the call returns. */
export async function callClaude(call: ClaudeCall): Promise<ClaudeResult> {
  const params: Anthropic.MessageCreateParamsNonStreaming = {
    model: call.model,
    max_tokens: call.maxTokens,
    ...(call.system ? { system: call.system } : {}),
    messages: [{ role: "user", content: call.prompt }],
  };
  if (call.effort) params.output_config = { effort: call.effort };
  if (call.noThinking) params.thinking = { type: "disabled" };

  const opts = call.timeoutMs ? { timeout: call.timeoutMs } : undefined;
  const response = await client().messages.create(params, opts);

  const tokensIn = response.usage?.input_tokens ?? null;
  const tokensOut = response.usage?.output_tokens ?? null;
  void recordUsage({
    provider: "anthropic",
    operation: call.operation,
    model: call.model,
    tokensIn,
    tokensOut,
  });

  if (response.stop_reason === "refusal") throw new Error(`${call.operation}: Claude declined the request.`);
  if (response.stop_reason === "max_tokens") throw new Error(`${call.operation}: reply cut off at ${call.maxTokens} tokens.`);

  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();
  return { text, tokensIn, tokensOut };
}
