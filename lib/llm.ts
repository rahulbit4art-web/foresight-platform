import OpenAI from "openai";
import { z } from "zod";

/**
 * Provider-abstracted LLM access.
 * xAI's API is OpenAI-compatible, so the OpenAI SDK works by pointing baseURL
 * at https://api.x.ai/v1. Swapping providers later is a config change, not a
 * code change.
 */
const client = new OpenAI({
  apiKey: process.env.LLM_API_KEY ?? "missing",
  baseURL: process.env.LLM_BASE_URL ?? "https://api.x.ai/v1",
});

export const MODEL_FAST = process.env.LLM_MODEL_FAST ?? "grok-4-1-fast";
export const MODEL_SMART = process.env.LLM_MODEL_SMART ?? "grok-4.3";

function stripFences(raw: string): string {
  return raw.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
}

/** Plain completion. */
export async function llmText(opts: {
  system: string;
  user: string;
  model?: string;
}): Promise<string> {
  const res = await client.chat.completions.create({
    model: opts.model ?? MODEL_SMART,
    messages: [
      { role: "system", content: opts.system },
      { role: "user", content: opts.user },
    ],
    temperature: 0.4,
  });
  return res.choices[0]?.message?.content ?? "";
}

/**
 * JSON completion validated against a zod schema. Retries once on a parse or
 * validation failure, feeding the error back to the model. This is what keeps
 * the deterministic counting stage downstream safe — labels come back clean.
 */
export async function llmJSON<T>(opts: {
  system: string;
  user: string;
  schema: z.ZodType<T>;
  model?: string;
}): Promise<T> {
  const model = opts.model ?? MODEL_SMART;
  let lastErr = "";

  for (let attempt = 0; attempt < 2; attempt++) {
    const user =
      attempt === 0
        ? opts.user
        : `${opts.user}\n\nYour previous reply was invalid JSON for this task: ${lastErr}\nReturn ONLY corrected JSON.`;

    const raw = await client.chat.completions.create({
      model,
      messages: [
        { role: "system", content: opts.system },
        { role: "user", content: user },
      ],
      temperature: 0.3,
      response_format: { type: "json_object" },
    });

    const content = stripFences(raw.choices[0]?.message?.content ?? "");
    try {
      return opts.schema.parse(JSON.parse(content));
    } catch (e) {
      lastErr = e instanceof Error ? e.message : String(e);
    }
  }
  throw new Error(`LLM JSON validation failed: ${lastErr}`);
}
