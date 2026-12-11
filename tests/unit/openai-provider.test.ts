import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { describe, expect, it, vi } from "vitest";
import { parseAiLimits, parseOpenAIConfig, type OpenAIConfig } from "@/lib/ai/config";
import { buildConceptContext } from "@/lib/ai/context";
import { createOpenAIProvider, describeOpenAIError } from "@/lib/ai/providers/openai";
import { ProviderError } from "@/lib/ai/providers/types";
import { conceptBatchSchema, conceptBatchWireSchema } from "@/lib/ai/schemas";

const config: OpenAIConfig = {
  apiKey: "sk-test",
  model: "test-model",
  effort: "low",
  pricePerMTok: { input: 2, output: 8 },
};
const context = buildConceptContext({
  rider: [{ versionId: "rv", entryId: "re", title: "Voice", kind: "voice", body: "Dry.", status: "approved" }],
  ideas: [{ id: "i1", text: "Group texts", url: null, projectId: null }],
  projects: [],
  count: 2,
});
const batch = {
  concepts: [
    {
      title: "T",
      hook: "H",
      premise: "",
      audience: "",
      whyItMatters: "",
      visualDirection: "",
      series: null,
      nature: "observation",
      outputs: [{ type: "essay", format: null, why: "w" }],
      sourceRefs: ["I1"],
      claimFlags: [],
    },
  ],
};

function fakeClient(response: unknown) {
  const parse = vi.fn().mockResolvedValue(response);
  return { client: { responses: { parse } } as unknown as Pick<OpenAI, "responses">, parse };
}

const completed = (over: object = {}) => ({
  status: "completed",
  incomplete_details: null,
  output: [{ type: "message", content: [{ type: "output_text", text: "{}" }] }],
  output_parsed: batch,
  usage: { input_tokens: 1000, output_tokens: 500, output_tokens_details: { reasoning_tokens: 200 } },
  ...over,
});

describe("the OpenAI provider", () => {
  it("sends the system prompt as instructions, labelled inputs in order, strict format, and store: false", async () => {
    const { client, parse } = fakeClient(completed());
    await createOpenAIProvider(config, client).generateConcepts(context);
    const body = parse.mock.calls[0][0];
    expect(body.model).toBe("test-model");
    expect(body.store).toBe(false);
    expect(body.instructions).toMatch(/editorial and creative department of So Much! Studios/);
    expect(body.input.map((m: { content: string }) => m.content.split("\n")[0])).toEqual([
      "## TASK",
      "## RIDER",
      "## SOURCES",
    ]);
    expect(body.text.format.type).toBe("json_schema");
    expect(body.text.format.strict).toBe(true);
    expect(body.reasoning).toEqual({ effort: "low" });
  });

  it("omits reasoning when no effort is configured", async () => {
    const { client, parse } = fakeClient(completed());
    await createOpenAIProvider({ ...config, effort: null }, client).generateConcepts(context);
    expect(parse.mock.calls[0][0]).not.toHaveProperty("reasoning");
  });

  it("returns the parsed batch with token usage and a cost estimate", async () => {
    const { client } = fakeClient(completed());
    const result = await createOpenAIProvider(config, client).generateConcepts(context);
    expect(conceptBatchSchema.parse(result.output)).toEqual(batch);
    expect(result.usage).toEqual({ inputTokens: 1000, outputTokens: 500, reasoningTokens: 200, costUsd: 0.006 });
  });

  it("turns incomplete responses and refusals into clear failures", async () => {
    const short = fakeClient(completed({ status: "incomplete", incomplete_details: { reason: "max_output_tokens" } }));
    await expect(createOpenAIProvider(config, short.client).generateConcepts(context)).rejects.toThrow(
      /ran out of room/,
    );
    const refused = fakeClient(
      completed({ output: [{ type: "message", content: [{ type: "refusal", refusal: "no" }] }], output_parsed: null }),
    );
    await expect(createOpenAIProvider(config, refused.client).generateConcepts(context)).rejects.toThrow(/declined/);
    const empty = fakeClient(completed({ output_parsed: null }));
    await expect(createOpenAIProvider(config, empty.client).generateConcepts(context)).rejects.toThrow(
      /no structured output/,
    );
  });
});

describe("OpenAI errors", () => {
  const apiError = (status: number, message = "x") => new OpenAI.APIError(status, { message }, message, new Headers());

  it.each([
    [401, /rejected the API key/, false],
    [404, /doesn't recognise the model “test-model”/, false],
    [500, /problem on its side/, true],
  ])("status %i", (status, message, retryable) => {
    const error = describeOpenAIError(apiError(status), "test-model");
    expect(error).toBeInstanceOf(ProviderError);
    expect(error.message).toMatch(message);
    expect(error.retryable).toBe(retryable);
  });

  it("tells quota from rate limiting", () => {
    expect(describeOpenAIError(apiError(429, "You exceeded your current quota"), "m").message).toMatch(/out of credit/);
    expect(describeOpenAIError(apiError(429, "Rate limit reached"), "m").message).toMatch(/rate-limiting/);
  });

  it("never echoes the key", () => {
    const error = describeOpenAIError(apiError(401, "Incorrect API key provided: sk-test"), "m");
    expect(error.message).not.toContain("sk-test");
  });
});

describe("OpenAI settings", () => {
  it("name what's missing, never values", () => {
    const result = parseOpenAIConfig({});
    expect(result).toEqual({
      ok: false,
      problem:
        "OpenAI is selected but OPENAI_API_KEY and OPENAI_TEXT_MODEL aren't set. Add them in Vercel, then redeploy.",
    });
  });

  it("reject keys that aren't secret keys, and unknown efforts", () => {
    expect(parseOpenAIConfig({ OPENAI_API_KEY: "pk-123", OPENAI_TEXT_MODEL: "m" })).toMatchObject({ ok: false });
    expect(
      parseOpenAIConfig({ OPENAI_API_KEY: "sk-1", OPENAI_TEXT_MODEL: "gpt-x", OPENAI_REASONING_EFFORT: "turbo" }),
    ).toMatchObject({ ok: false, problem: expect.stringContaining("OPENAI_REASONING_EFFORT") });
  });

  it("accept a complete configuration, with prices only when both are set", () => {
    expect(
      parseOpenAIConfig({ OPENAI_API_KEY: " sk-1 ", OPENAI_TEXT_MODEL: "gpt-x", OPENAI_PRICE_INPUT_PER_MTOK: "2" }),
    ).toEqual({
      ok: true,
      config: { apiKey: "sk-1", model: "gpt-x", effort: null, pricePerMTok: null },
    });
  });

  it("fall back to safe limits", () => {
    expect(parseAiLimits({})).toEqual({ dailyRunLimit: 20, timeoutMs: 90_000 });
    expect(parseAiLimits({ AI_DAILY_RUN_LIMIT: "5", AI_TIMEOUT_MS: "60000" })).toEqual({
      dailyRunLimit: 5,
      timeoutMs: 60_000,
    });
    expect(parseAiLimits({ AI_DAILY_RUN_LIMIT: "-1" })).toEqual({ dailyRunLimit: 20, timeoutMs: 90_000 });
  });
});

describe("the strict output schema", () => {
  it("requires every field and allows no extras, as strict structured output needs", () => {
    const schema = zodTextFormat(conceptBatchWireSchema, "concept_batch").schema as Record<string, unknown>;
    const objects: Record<string, unknown>[] = [];
    const walk = (node: unknown) => {
      if (!node || typeof node !== "object") return;
      const n = node as Record<string, unknown>;
      if (n.type === "object" && n.properties) objects.push(n);
      Object.values(n).forEach(walk);
    };
    walk(schema);
    expect(objects.length).toBeGreaterThanOrEqual(4);
    for (const object of objects) {
      expect(object.additionalProperties).toBe(false);
      expect([...(object.required as string[])].sort()).toEqual(Object.keys(object.properties as object).sort());
    }
  });
});
