import "server-only";
import { env } from "@/lib/config/env";
import { parseAiLimits, parseOpenAIConfig } from "../config";
import { mockProvider } from "./mock";
import { createOpenAIProvider } from "./openai";
import { ProviderError, type ConceptProvider } from "./types";

/** Limits for generation, from AI_DAILY_RUN_LIMIT and AI_TIMEOUT_MS. */
export function aiLimits() {
  return parseAiLimits(process.env);
}

/** The configured provider. OpenAI settings are checked here, so a mistake fails one run, not the app. */
export function conceptProvider(): ConceptProvider {
  if (env().AI_PROVIDER === "mock") return mockProvider;
  const parsed = parseOpenAIConfig(process.env);
  if (!parsed.ok) throw new ProviderError(parsed.problem, false);
  return createOpenAIProvider(parsed.config, undefined, aiLimits().timeoutMs);
}

export { ProviderError };
