import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import type { OpenAIConfig } from "../config";
import type { ConceptContext } from "../context";
import { renderConceptRequest } from "../prompt";
import { conceptBatchWireSchema } from "../schemas";
import { ProviderError, type ConceptProvider } from "./types";

/**
 * OpenAI Responses API with structured output (brief §05, §07). Server-only.
 *
 * - The system prompt goes in `instructions`; task, Rider, instruction and sources are
 *   separate, labelled input messages, in precedence order.
 * - `store: false`: OpenAI doesn't keep the response for later retrieval.
 * - The output is parsed against a strict JSON schema; the orchestrator then checks it
 *   again against our own limits and the deterministic validator.
 * - Errors become plain, actionable messages. Nothing from the request is logged.
 */

type ResponsesClient = Pick<OpenAI, "responses">;

const MAX_OUTPUT_TOKENS = 12_000;

export function createOpenAIProvider(
  config: OpenAIConfig,
  client?: ResponsesClient,
  timeoutMs = 90_000,
): ConceptProvider {
  const openai: ResponsesClient = client ?? new OpenAI({ apiKey: config.apiKey, maxRetries: 1, timeout: timeoutMs });
  return {
    name: "openai",
    model: config.model,
    async generateConcepts(context: ConceptContext) {
      const { system, inputs } = renderConceptRequest(context);
      let response;
      try {
        response = await openai.responses.parse({
          model: config.model,
          instructions: system,
          input: inputs.map((part) => ({
            role: "user" as const,
            content: `## ${part.label.toUpperCase()}\n\n${part.text}`,
          })),
          text: { format: zodTextFormat(conceptBatchWireSchema, "concept_batch") },
          max_output_tokens: MAX_OUTPUT_TOKENS,
          store: false,
          ...(config.effort ? { reasoning: { effort: config.effort } } : {}),
        });
      } catch (error) {
        throw describeOpenAIError(error, config.model);
      }

      if (response.status === "incomplete") {
        const reason = response.incomplete_details?.reason;
        throw new ProviderError(
          reason === "content_filter"
            ? "OpenAI stopped this response on content grounds. Nothing was saved."
            : "OpenAI ran out of room before finishing. Try fewer concepts.",
          reason !== "content_filter",
        );
      }
      const refusal = response.output
        .flatMap((item) => (item.type === "message" ? item.content : []))
        .find((part) => part.type === "refusal");
      if (refusal) throw new ProviderError("The model declined this request. Nothing was saved.", false);
      if (!response.output_parsed) throw new ProviderError("OpenAI returned no structured output. Try again.", true);

      const usage = response.usage;
      const inputTokens = usage?.input_tokens ?? 0;
      const outputTokens = usage?.output_tokens ?? 0;
      const costUsd = config.pricePerMTok
        ? Math.round(
            ((inputTokens * config.pricePerMTok.input + outputTokens * config.pricePerMTok.output) / 1e6) * 1e5,
          ) / 1e5
        : undefined;
      return {
        output: response.output_parsed,
        usage: {
          inputTokens,
          outputTokens,
          reasoningTokens: usage?.output_tokens_details?.reasoning_tokens ?? 0,
          ...(costUsd !== undefined ? { costUsd } : {}),
        },
      };
    },
  };
}

/** Turn SDK errors into messages the owner can act on. Never includes the key or the prompt. */
export function describeOpenAIError(error: unknown, model: string): ProviderError {
  if (error instanceof ProviderError) return error;
  if (error instanceof OpenAI.APIConnectionTimeoutError) {
    return new ProviderError("OpenAI didn't answer in time. Try again.", true);
  }
  if (error instanceof OpenAI.APIConnectionError) {
    return new ProviderError("Couldn't reach OpenAI. Try again in a moment.", true);
  }
  if (error instanceof OpenAI.APIError) {
    const status = error.status ?? 0;
    if (status === 401) return new ProviderError("OpenAI rejected the API key. Check OPENAI_API_KEY in Vercel.", false);
    if (status === 403) return new ProviderError("This OpenAI key isn't allowed to use that model or project.", false);
    if (status === 404) {
      return new ProviderError(`OpenAI doesn't recognise the model “${model}”. Check OPENAI_TEXT_MODEL.`, false);
    }
    if (status === 429) {
      return /quota|billing|credit/i.test(error.message)
        ? new ProviderError("The OpenAI account is out of credit or over its quota. Check billing at OpenAI.", false)
        : new ProviderError("OpenAI is rate-limiting requests. Wait a minute and try again.", true);
    }
    if (status === 400) {
      return new ProviderError("OpenAI refused the request format. This needs a code fix; nothing was saved.", false);
    }
    if (status >= 500) return new ProviderError("OpenAI had a problem on its side. Try again.", true);
  }
  return new ProviderError("The OpenAI request failed. Try again.", true);
}
