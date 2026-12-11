import type { ConceptContext } from "../context";

/** A creative provider. Server-only; components never import from lib/ai. */
export interface ConceptProvider {
  name: "mock" | "openai";
  model: string;
  /** Returns raw, unvalidated output. The caller parses it with conceptBatchSchema. */
  generateConcepts(context: ConceptContext): Promise<{ output: unknown; usage?: Record<string, number> }>;
}

/** A failure the person can act on: shown as-is, and the run is marked failed. */
export class ProviderError extends Error {
  constructor(
    message: string,
    public readonly retryable: boolean,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}
