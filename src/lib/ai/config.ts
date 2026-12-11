import { z } from "zod";

/**
 * Creative-provider settings, read from the environment by the server only. Separate
 * from the app's core env() so a missing OpenAI key can never take the whole app down:
 * generation reports it plainly instead. Messages name variables, never values.
 */

export const REASONING_EFFORTS = ["none", "minimal", "low", "medium", "high", "xhigh", "max"] as const;

const positive = (fallback: number) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() ? Number(v) : undefined),
    z.number().positive().default(fallback),
  );

const limitsSchema = z.object({
  dailyRunLimit: positive(20).pipe(z.number().int().max(500)),
  timeoutMs: positive(90_000).pipe(z.number().max(300_000)),
});

export function parseAiLimits(raw: Record<string, string | undefined>) {
  const parsed = limitsSchema.safeParse({ dailyRunLimit: raw.AI_DAILY_RUN_LIMIT, timeoutMs: raw.AI_TIMEOUT_MS });
  return parsed.success ? parsed.data : { dailyRunLimit: 20, timeoutMs: 90_000 };
}

export type OpenAIConfig = {
  apiKey: string;
  model: string;
  effort: (typeof REASONING_EFFORTS)[number] | null;
  pricePerMTok: { input: number; output: number } | null;
};

export function parseOpenAIConfig(
  raw: Record<string, string | undefined>,
): { ok: true; config: OpenAIConfig } | { ok: false; problem: string } {
  const apiKey = raw.OPENAI_API_KEY?.trim();
  const model = raw.OPENAI_TEXT_MODEL?.trim();
  const missing = [!apiKey && "OPENAI_API_KEY", !model && "OPENAI_TEXT_MODEL"].filter(Boolean);
  if (missing.length) {
    return {
      ok: false,
      problem: `OpenAI is selected but ${missing.join(" and ")} ${missing.length > 1 ? "aren't" : "isn't"} set. Add ${missing.length > 1 ? "them" : "it"} in Vercel, then redeploy.`,
    };
  }
  if (apiKey!.startsWith("NEXT_PUBLIC") || !/^sk-/.test(apiKey!)) {
    return { ok: false, problem: "OPENAI_API_KEY doesn't look like an OpenAI secret key (they start with sk-)." };
  }
  if (!/^[A-Za-z0-9._:-]{2,80}$/.test(model!)) {
    return { ok: false, problem: "OPENAI_TEXT_MODEL doesn't look like a model id." };
  }
  const effortRaw = raw.OPENAI_REASONING_EFFORT?.trim().toLowerCase();
  const effort = effortRaw
    ? (REASONING_EFFORTS as readonly string[]).includes(effortRaw)
      ? (effortRaw as OpenAIConfig["effort"])
      : undefined
    : null;
  if (effort === undefined) {
    return {
      ok: false,
      problem: `OPENAI_REASONING_EFFORT must be one of: ${REASONING_EFFORTS.join(", ")}, or left empty.`,
    };
  }
  const input = Number(raw.OPENAI_PRICE_INPUT_PER_MTOK);
  const output = Number(raw.OPENAI_PRICE_OUTPUT_PER_MTOK);
  const pricePerMTok = input > 0 && output > 0 ? { input, output } : null;
  return { ok: true, config: { apiKey: apiKey!, model: model!, effort, pricePerMTok } };
}
