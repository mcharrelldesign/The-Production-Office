import "server-only";
import { env } from "@/lib/config/env";
import { mockProvider } from "./mock";
import { ProviderError, type ConceptProvider } from "./types";

/** The configured provider. OpenAI is wired in its own slice; until then it says so plainly. */
export function conceptProvider(): ConceptProvider {
  const name = env().AI_PROVIDER;
  if (name === "mock") return mockProvider;
  throw new ProviderError(
    "AI_PROVIDER is set to openai, but the OpenAI connection isn't built yet. Set AI_PROVIDER=mock for now.",
    false,
  );
}

export { ProviderError };
