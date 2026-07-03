import {
  AnalyzeEvent,
  BaseQuestion,
  BaseQuestionSet,
  Confidence,
  ParsedIdea,
  RichQuestion,
  Verdict,
} from "./schema";
import { llmJSON, MODEL_SMART } from "./llm";
import { researchQuestion } from "./research";
import { DISCOVERY_SYSTEM, VERDICT_SYSTEM } from "./discovery-framework";
import { mockPipeline } from "./mock";

/* ---------------- Stage A — parse the idea ---------------- */
async function parseIdea(idea: string): Promise<ParsedIdea> {
  return llmJSON({
    model: MODEL_SMART,
    schema: ParsedIdea,
    system:
      "Turn a rough startup idea into a research plan. Identify the underlying PROBLEM " +
      "and target user, then a concise web-search focus in the words people use (not your " +
      "product). If too vague, set needsClarification true with ONE short clarifying question. " +
      'Return ONLY JSON: {"problem","targetUser","searchQuery","needsClarification","clarifyingQuestion"}.',
    user: `Idea: ${idea}`,
  });
}

/* ---------------- Stage B — generate questions (text + why) ---------------- */
async function generateQuestions(idea: ParsedIdea): Promise<BaseQuestion[]> {
  const { questions } = await llmJSON({
    model: MODEL_SMART,
    schema: BaseQuestionSet,
    system: DISCOVERY_SYSTEM,
    user: `Problem: ${idea.problem}\nTarget user: ${idea.targetUser}`,
  });
  return questions;
}

function confidenceFor(n: number): Confidence {
  if (n >= 3) return "strong";
  if (n >= 2) return "moderate";
  return "low";
}

/* ---------------- Stage E — verdict from synthesized findings ---------------- */
async function buildVerdict(idea: ParsedIdea, rich: RichQuestion[]): Promise<Verdict> {
  const ctx = rich
    .filter((q) => q.clusters.length)
    .map((q) => {
      const cl = q.clusters
        .map((c) => `  ${c.category}: ${c.bullets.join("; ")}`)
        .join("\n");
      return `Q: ${q.text}\n${cl}`;
    })
    .join("\n\n");
  return llmJSON({
    model: MODEL_SMART,
    schema: Verdict,
    system: VERDICT_SYSTEM,
    user: `Idea problem: ${idea.problem}\nTarget user: ${idea.targetUser}\n\nSynthesized findings (secondary web signal only):\n${ctx || "(little public signal was found)"}`,
  });
}

/* ---------------- Orchestrator ---------------- */
export async function* runPipeline(
  idea: string,
  clarificationAnswer?: string
): AsyncGenerator<AnalyzeEvent> {
  if (process.env.FIRSTSIGHT_MOCK === "1") {
    yield* mockPipeline();
    return;
  }

  try {
    yield { type: "status", message: "Reading your idea…" };
    const fullIdea = clarificationAnswer ? `${idea}\nClarification: ${clarificationAnswer}` : idea;
    const parsed = await parseIdea(fullIdea);

    if (parsed.needsClarification && parsed.clarifyingQuestion && !clarificationAnswer) {
      yield { type: "clarify", question: parsed.clarifyingQuestion };
      return;
    }

    yield { type: "status", message: "Drafting your discovery questions…" };
    const base = await generateQuestions(parsed);

    yield {
      type: "status",
      message: `Researching ${base.length} questions across the web…`,
    };

    // Per-question research, run in parallel to bound latency.
    const ctx = { problem: parsed.problem, targetUser: parsed.targetUser };
    const researched = await Promise.all(base.map((q) => researchQuestion(q, ctx)));

    const rich: RichQuestion[] = base.map((q, i) => {
      const r = researched[i];
      const valid = r.sources.length > 0;
      return {
        text: q.text,
        why: q.why,
        clusters: valid ? r.clusters : [],
        listenFor: r.listenFor,
        founderPattern: r.founderPattern,
        sources: r.sources,
        sourceCount: r.sources.length,
        confidence: confidenceFor(r.sources.length),
      };
    });

    yield { type: "questions", questions: rich };

    yield { type: "status", message: "Writing your honest next step…" };
    const verdict = await buildVerdict(parsed, rich);
    yield { type: "verdict", verdict };

    yield { type: "done" };
  } catch (e) {
    yield {
      type: "error",
      message: e instanceof Error ? e.message : "Something went wrong while analyzing.",
    };
  }
}
