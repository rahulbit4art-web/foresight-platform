import { z } from "zod";

/* ---------- Stage A: parsed idea ---------- */
export const ParsedIdea = z.object({
  problem: z.string(),
  targetUser: z.string(),
  searchQuery: z.string(),
  needsClarification: z.boolean(),
  clarifyingQuestion: z.string().nullable(),
});
export type ParsedIdea = z.infer<typeof ParsedIdea>;

/* ---------- Stage B: questions (text + why only; research comes per-question) ---------- */
export const BaseQuestion = z.object({ text: z.string(), why: z.string() });
export const BaseQuestionSet = z.object({
  questions: z.array(BaseQuestion).min(4).max(8),
});
export type BaseQuestion = z.infer<typeof BaseQuestion>;

/* ---------- Per-question research (Grok web_search → affinity clusters) ---------- */
export interface WebSource {
  url: string;
  title: string;
  domain: string;
}
// "What This Question Helps Uncover": clustered, synthesized findings.
export const Cluster = z.object({
  category: z.string(),
  bullets: z.array(z.string()).min(1).max(5),
});
export const ResearchOut = z.object({
  clusters: z.array(Cluster).min(0).max(6),
  listenFor: z.array(z.string()).min(0).max(6),
  founderPattern: z.string().default(""),
});
export type Cluster = z.infer<typeof ResearchOut>["clusters"][number];

export type Confidence = "strong" | "moderate" | "low";
export interface Source {
  title: string;
  url: string;
  domain: string;
}

/* ---------- UI-facing enriched question ---------- */
export interface RichQuestion {
  text: string;
  why: string;
  clusters: Cluster[]; // synthesized findings from this question's research
  listenFor: string[]; // reflection prompts referencing those findings
  founderPattern: string; // one synthesized insight (taught wisdom, no source)
  sources: Source[]; // supporting evidence (validated citations)
  sourceCount: number;
  confidence: Confidence;
}

/* ---------- Verdict ---------- */
export const Verdict = z.object({
  whatShows: z.string(),
  whatsMissing: z.string(),
});
export type Verdict = z.infer<typeof Verdict>;

/* ---------- Streaming events ---------- */
export type AnalyzeEvent =
  | { type: "status"; message: string }
  | { type: "clarify"; question: string }
  | { type: "questions"; questions: RichQuestion[] }
  | { type: "verdict"; verdict: Verdict }
  | { type: "done" }
  | { type: "error"; message: string };
