import { BaseQuestion, ResearchOut, Cluster, Source, WebSource } from "./schema";
import { MODEL_SMART } from "./llm";
import { RESEARCH_SYSTEM } from "./discovery-framework";

/**
 * Per-question web research via xAI's Agent Tools API (Responses endpoint).
 * Each question gets its own focused web_search; the model synthesizes an
 * affinity diagram (clusters of recurring findings) grounded in what it found.
 *
 * Honesty guardrails:
 * - Source links shown to the user are validated against the citations the API
 *   actually returned (collectCitations) — never invented.
 * - If no citations come back, we return no clusters: findings are only shown
 *   when there is real evidence behind them.
 *
 * NOTE: xAI retired the old Live Search `search_parameters` on 2026-01-12; this
 * uses the current `tools: [{type:"web_search"}]` approach. We can't verify the
 * exact citation field shape without a live key, so parsing is defensive.
 */

const BASE = process.env.LLM_BASE_URL ?? "https://api.x.ai/v1";

function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function collectCitations(obj: unknown, acc = new Set<string>()): Set<string> {
  if (!obj) return acc;
  if (typeof obj === "string") {
    const m = obj.match(/https?:\/\/[^\s"'<>)\]]+/g);
    if (m) m.forEach((u) => acc.add(u.replace(/[.,]$/, "")));
    return acc;
  }
  if (Array.isArray(obj)) {
    obj.forEach((v) => collectCitations(v, acc));
    return acc;
  }
  if (typeof obj === "object") {
    Object.values(obj as Record<string, unknown>).forEach((v) => collectCitations(v, acc));
  }
  return acc;
}

function extractText(payload: any): string {
  if (typeof payload.output_text === "string") return payload.output_text;
  const out = payload.output ?? payload.choices ?? [];
  const chunks: string[] = [];
  const walk = (n: any) => {
    if (!n || typeof n === "string") return;
    if (n.type === "output_text" && typeof n.text === "string") chunks.push(n.text);
    else if (typeof n.text === "string" && n.type !== "reasoning") chunks.push(n.text);
    if (n.message?.content) walk(n.message.content);
    if (Array.isArray(n.content)) n.content.forEach(walk);
    if (Array.isArray(n)) n.forEach(walk);
  };
  (Array.isArray(out) ? out : [out]).forEach(walk);
  return chunks.join("\n");
}

const stripFences = (s: string) => s.replace(/```(?:json)?/gi, "").trim();

export interface QuestionResearch {
  clusters: Cluster[];
  listenFor: string[];
  founderPattern: string;
  sources: Source[];
}

const EMPTY: QuestionResearch = { clusters: [], listenFor: [], founderPattern: "", sources: [] };

export async function researchQuestion(
  q: BaseQuestion,
  ctx: { problem: string; targetUser: string }
): Promise<QuestionResearch> {
  const user = `Problem space: ${ctx.problem}\nWho has it: ${ctx.targetUser}\n\nDiscovery question to research:\n"${q.text}"\n\nResearch what people consistently report that's relevant to this question.`;

  let payload: any;
  try {
    const res = await fetch(`${BASE}/responses`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.LLM_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL_SMART,
        input: [
          { role: "system", content: RESEARCH_SYSTEM },
          { role: "user", content: user },
        ],
        tools: [{ type: "web_search" }],
      }),
    });
    if (!res.ok) return EMPTY;
    payload = await res.json();
  } catch {
    return EMPTY;
  }

  const citations = collectCitations(payload);
  const text = stripFences(extractText(payload));

  let parsed: { clusters: Cluster[]; listenFor: string[]; founderPattern: string };
  try {
    parsed = ResearchOut.parse(JSON.parse(text));
  } catch {
    const m = text.match(/\{[\s\S]*\}/);
    if (!m) return EMPTY;
    try {
      parsed = ResearchOut.parse(JSON.parse(m[0]));
    } catch {
      return EMPTY;
    }
  }

  // Build sources from real citations only.
  const sources: Source[] = [...citations]
    .filter((u) => /^https?:\/\//.test(u))
    .slice(0, 4)
    .map((url) => ({ url, domain: domainOf(url), title: domainOf(url) }));

  // No real sources → no synthesized findings (honesty gate). listenFor and
  // founderPattern are taught guidance, not findings, so they may still appear.
  if (sources.length === 0) {
    return { clusters: [], listenFor: parsed.listenFor ?? [], founderPattern: parsed.founderPattern ?? "", sources: [] };
  }

  return { clusters: parsed.clusters ?? [], listenFor: parsed.listenFor ?? [], founderPattern: parsed.founderPattern ?? "", sources };
}
