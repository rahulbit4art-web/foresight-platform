import type { AnalyzeEvent, RichQuestion, Verdict } from "./schema";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const src = (url: string, d: string) => ({ title: d, url, domain: d });

const MOCK_QUESTIONS: RichQuestion[] = [
  {
    text: "Walk me through the last time you bought shoes online and they didn't fit the way you expected.",
    why: "Past behavior predicts reality better than opinions.",
    clusters: [
      { category: "Pain Points", bullets: [
        "Sizing differs significantly between brands.",
        "Width is often a bigger issue than length.",
        "Shoes feel fine at first but hurt after prolonged use.",
        "Returning poorly-fitting shoes is slow and annoying.",
      ]},
      { category: "Existing Workarounds", bullets: [
        "Ordering multiple sizes and returning the extras.",
        "Reading Reddit and community reviews before buying.",
        "Sticking to brands they already know fit.",
      ]},
    ],
    listenFor: [
      "Which of these pain points did you personally hit?",
      "Which workaround did you end up using?",
      "Did anything here surprise you?",
    ],
    founderPattern: "People reveal real trade-offs only when recounting concrete past purchases, not when asked about preferences.",
    sources: [src("https://www.reddit.com/r/femalefashionadvice/comments/ex1", "reddit.com"), src("https://www.reddit.com/r/BuyItForLife/comments/ex2", "reddit.com"), src("https://www.indiehackers.com/post/ex3", "indiehackers.com")],
    sourceCount: 3, confidence: "strong",
  },
  {
    text: "What did you do right after the shoes didn't fit?",
    why: "Where people quit or work around is where the real friction lives.",
    clusters: [
      { category: "Customer Needs", bullets: [
        "Greater confidence when ordering online.",
        "Personalized sizing recommendations.",
        "Better prediction of long-term comfort.",
      ]},
      { category: "Decision Drivers", bullets: [
        "Return policy.",
        "Trusted reviews.",
        "Brand familiarity.",
      ]},
    ],
    listenFor: [
      "Which need mattered most to you?",
      "What drove your next decision — comfort, price, returns?",
      "Did you give up or try again?",
    ],
    founderPattern: "What people do right after a failure reveals the strength of the pain better than how they describe the problem.",
    sources: [src("https://www.reddit.com/r/shoes/comments/ex4", "reddit.com"), src("https://news.ycombinator.com/item?id=ex5", "news.ycombinator.com")],
    sourceCount: 2, confidence: "moderate",
  },
  {
    text: "How did you decide whether it was worth ordering online again after that?",
    why: "Surfaces the real decision criteria — and willingness to pay.",
    clusters: [],
    listenFor: [],
    founderPattern: "Repeat behavior — buying again despite a bad experience — is one of the strongest signals a problem is tolerated, not urgent.",
    sources: [],
    sourceCount: 0, confidence: "low",
  },
];

const MOCK_VERDICT: Verdict = {
  whatShows:
    "Across public discussion, the loudest recurring problems are inconsistent sizing between brands and width fit — and people already work around it by over-ordering and reading reviews. That's real, repeated frustration.",
  whatsMissing:
    "Almost nothing shows whether people would pay for a fix, or trust a sizing recommendation enough to skip their over-ordering habit. The web can't answer that — only real people can.",
};

const STEPS = [
  "Reading your idea…",
  "Drafting your discovery questions…",
  "Researching each question across the web…",
  "Synthesizing what people consistently report…",
  "Writing your honest next step…",
];

export async function* mockPipeline(): AsyncGenerator<AnalyzeEvent> {
  const delays = [700, 900, 1500, 1100, 800];
  for (let i = 0; i < STEPS.length; i++) {
    yield { type: "status", message: STEPS[i] };
    await sleep(delays[i]);
    if (i === 3) yield { type: "questions", questions: MOCK_QUESTIONS };
  }
  yield { type: "verdict", verdict: MOCK_VERDICT };
  yield { type: "done" };
}
