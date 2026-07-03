"use client";

import { useRef, useState } from "react";
import Processing, { type Step } from "@/components/Processing";
import Results from "@/components/Results";
import type { AnalyzeEvent, RichQuestion, Verdict } from "@/lib/schema";

type Phase = "input" | "clarify" | "processing" | "results";

const clean = (s: string) => s.trim().replace(/[.!]+$/, "");
function compose(who: string, problem: string, outcome: string) {
  return `This idea is for ${clean(who) || "[who it's for]"} who struggle with ${
    clean(problem) || "[what's hard today]"
  }. Success looks like ${clean(outcome) || "[what gets better]"}.`;
}

export default function Home() {
  const [phase, setPhase] = useState<Phase>("input");
  const [idea, setIdea] = useState("");
  const [clarifyQ, setClarifyQ] = useState("");
  const [clarifyA, setClarifyA] = useState("");
  const [steps, setSteps] = useState<Step[]>([]);
  const [questions, setQuestions] = useState<RichQuestion[]>([]);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [error, setError] = useState("");
  const startedRef = useRef(false);

  // Guide-me scaffold
  const [guideMode, setGuideMode] = useState(false);
  const [gWho, setGWho] = useState("");
  const [gProblem, setGProblem] = useState("");
  const [gOutcome, setGOutcome] = useState("");
  const [composed, setComposed] = useState("");
  const [composedDirty, setComposedDirty] = useState(false);

  const auto = compose(gWho, gProblem, gOutcome);
  const composedValue = composedDirty ? composed : auto;
  const guideReady =
    (gWho.trim() && gProblem.trim() && gOutcome.trim()) ||
    (composedDirty && composed.trim().length > 8);

  async function analyze(clarification?: string, ideaOverride?: string) {
    const ideaText = ideaOverride ?? idea;
    setPhase("processing");
    setSteps([{ message: "Reading your idea…", done: false }]);
    setError("");

    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idea: ideaText, clarification }),
    });
    if (!res.ok || !res.body) {
      setError("Couldn't reach the analyzer. Check the server is running.");
      setPhase("input");
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = "";

    const pushStep = (message: string) =>
      setSteps((prev) => {
        const next = prev.map((s) => ({ ...s, done: true }));
        next.push({ message, done: false });
        return next;
      });

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const parts = buf.split("\n\n");
      buf = parts.pop() ?? "";
      for (const part of parts) {
        const line = part.replace(/^data: /, "").trim();
        if (!line) continue;
        let ev: AnalyzeEvent;
        try {
          ev = JSON.parse(line);
        } catch {
          continue;
        }
        handleEvent(ev, pushStep);
      }
    }
  }

  function handleEvent(ev: AnalyzeEvent, pushStep: (m: string) => void) {
    switch (ev.type) {
      case "status":
        pushStep(ev.message);
        break;
      case "clarify":
        setClarifyQ(ev.question);
        setPhase("clarify");
        break;
      case "questions":
        setQuestions(ev.questions);
        break;
      case "verdict":
        setVerdict(ev.verdict);
        break;
      case "done":
        setSteps((prev) => prev.map((s) => ({ ...s, done: true })));
        setPhase("results");
        break;
      case "error":
        setError(ev.message);
        setPhase("input");
        break;
    }
  }

  function submitIdea(e: React.FormEvent) {
    e.preventDefault();
    if (idea.trim().length < 3 || startedRef.current) return;
    analyze();
  }

  function submitGuide() {
    if (!guideReady) return;
    setIdea(composedValue);
    analyze(undefined, composedValue);
  }

  /* ---------------- Render ---------------- */

  if (phase === "processing") return <Processing steps={steps} />;
  if (phase === "results") return <Results questions={questions} verdict={verdict} />;

  if (phase === "clarify")
    return (
      <main className="mx-auto flex min-h-dvh max-w-reading flex-col justify-center px-6">
        <p className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-faint">One quick thing</p>
        <h1 className="mb-6 font-serif text-2xl leading-snug text-ink">{clarifyQ}</h1>
        <input
          autoFocus
          value={clarifyA}
          onChange={(e) => setClarifyA(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && clarifyA.trim() && analyze(clarifyA)}
          placeholder="Type your answer…"
          className="w-full rounded-xl border border-hair bg-card px-4 py-3 text-[15px] outline-none focus:border-teal"
        />
        <button
          onClick={() => clarifyA.trim() && analyze(clarifyA)}
          className="mt-4 self-start rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper hover:opacity-90"
        >
          Continue
        </button>
      </main>
    );

  // input / landing (dark hero)
  return (
    <main className="relative min-h-dvh overflow-hidden bg-[#101317] px-6">
      {/* warm glow behind the headline */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[70vh]"
        style={{
          background:
            "radial-gradient(60% 55% at 50% 30%, rgba(232,135,90,0.16) 0%, rgba(16,19,23,0) 70%)",
        }}
      />

      {/* top bar */}
      <div className="relative mx-auto flex max-w-4xl items-center justify-between pt-6">
        <div className="flex items-baseline gap-2">
          <span className="font-serif text-lg text-[#F7F3EC]">FirstSight</span>
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#6B7178]">
            by 4BitFactory
          </span>
        </div>
        <span className="rounded-full border border-[#2A2F36] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.15em] text-[#9BA0A7]">
          No sign-up · ~5 min
        </span>
      </div>

      <div className="relative mx-auto flex max-w-3xl flex-col items-center pb-24 pt-16 text-center sm:pt-24">
        <span className="mb-8 inline-flex items-center gap-2 rounded-full border border-[#3a2a22] bg-[#1a1310] px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.15em] text-[#E8A06A]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#E8875A]" /> Idea check · 5 minutes
        </span>

        <h1 className="font-serif text-[3rem] font-medium leading-[1.02] text-[#F7F3EC] sm:text-[4.2rem]">
          Stop guessing.
          <br />
          <span className="bg-gradient-to-b from-[#F4B183] to-[#E8703F] bg-clip-text text-transparent">
            Start validating.
          </span>
        </h1>

        <p className="mt-7 max-w-xl text-[17px] leading-relaxed text-[#9BA0A7] sm:text-[19px]">
          Type your rough idea. FirstSight reads what real people already say about the problem,
          then hands you the exact questions to ask them — so you learn what people{" "}
          <span className="text-[#F7F3EC]">actually do</span>, not what they guess.
        </p>

        {/* what you walk away with — instant clarity */}
        <div className="mt-10 grid w-full max-w-2xl gap-3 text-left sm:grid-cols-3">
          {[
            ["The right questions", "What to ask 5–8 real people — about behavior, not opinions."],
            ["What the world says", "Real discussion, distilled into patterns. Not a pile of links."],
            ["Your honest next step", "Exactly what to do this week to know if it's real."],
          ].map(([t, d]) => (
            <div key={t} className="rounded-2xl border border-[#22272e] bg-[#161a20] p-4">
              <p className="mb-1 text-[14px] font-medium text-[#F7F3EC]">{t}</p>
              <p className="text-[13px] leading-snug text-[#8A9099]">{d}</p>
            </div>
          ))}
        </div>

        {/* idea input */}
        <div className="mt-12 w-full max-w-2xl text-left">
          {!guideMode ? (
            <>
              <form onSubmit={submitIdea}>
                <textarea
                  autoFocus
                  value={idea}
                  onChange={(e) => setIdea(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submitIdea(e);
                  }}
                  rows={3}
                  placeholder="e.g. A platform that connects local farmers directly with busy home cooks."
                  className="w-full resize-none rounded-2xl border border-[#2A2F36] bg-[#191D23] px-5 py-4 text-[17px] leading-relaxed text-[#F7F3EC] outline-none transition-colors placeholder:text-[#6B7178] focus:border-[#3A6E6A]"
                />
                <div className="mt-4 flex flex-wrap items-center justify-center gap-4 sm:justify-start">
                  <button
                    type="submit"
                    disabled={idea.trim().length < 3}
                    className="rounded-full bg-[#F7F3EC] px-7 py-3 text-[15px] font-semibold text-[#101317] transition-opacity hover:opacity-90 disabled:opacity-40"
                  >
                    See the first read →
                  </button>
                  <span className="font-mono text-[12px] text-[#6B7178]">⌘/Ctrl + Enter</span>
                </div>
              </form>
              <button
                onClick={() => setGuideMode(true)}
                className="mt-5 text-[14px] text-[#E8A06A] underline-offset-4 hover:underline"
              >
                Not sure how to phrase it? Guide me →
              </button>
            </>
          ) : (
            <div>
              <p className="mb-6 font-mono text-[11px] uppercase tracking-[0.2em] text-[#E8A06A]">
                Guide me · answer three quick things
              </p>
              <GuideField n={1} label="Who is this idea for, or who is affected by it?"
                placeholder="students, parents, restaurant owners, retired people…"
                value={gWho} onChange={setGWho} />
              <GuideField n={2} label="What happens today that makes this idea needed?"
                placeholder="something is confusing, slow, expensive, risky, lonely, manual…"
                value={gProblem} onChange={setGProblem} />
              <GuideField n={3} label="If this idea worked, what would become better?"
                placeholder="people save time, make money, feel safer, learn faster…"
                value={gOutcome} onChange={setGOutcome} />

              <div className="mt-6 rounded-2xl border border-[#3A6E6A]/40 bg-[#141b1b] p-5">
                <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.15em] text-[#7FC0BA]">
                  Here's your idea — edit if you like
                </p>
                <textarea
                  value={composedValue}
                  onChange={(e) => {
                    setComposed(e.target.value);
                    setComposedDirty(true);
                  }}
                  rows={3}
                  className="w-full resize-none rounded-xl border border-[#2A2F36] bg-[#191D23] px-4 py-3 text-[16px] leading-relaxed text-[#F7F3EC] outline-none focus:border-[#3A6E6A]"
                />
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-4">
                <button
                  onClick={submitGuide}
                  disabled={!guideReady}
                  className="rounded-full bg-[#F7F3EC] px-7 py-3 text-[15px] font-semibold text-[#101317] transition-opacity hover:opacity-90 disabled:opacity-40"
                >
                  See the first read →
                </button>
                <button
                  onClick={() => setGuideMode(false)}
                  className="text-[14px] text-[#6B7178] underline-offset-4 hover:underline"
                >
                  ← back to a single sentence
                </button>
              </div>
            </div>
          )}

          {error && <p className="mt-6 text-center text-sm text-[#E8875A]">{error}</p>}
        </div>

        <p className="mt-14 max-w-lg text-[13px] leading-relaxed text-[#6B7178]">
          FirstSight gives you a first read from public discussion. It doesn't replace talking to
          real customers — it gets you ready to.
        </p>
      </div>
    </main>
  );
}

function GuideField({
  n, label, placeholder, value, onChange,
}: {
  n: number; label: string; placeholder: string; value: string; onChange: (v: string) => void;
}) {
  return (
    <div className="mb-5">
      <label className="mb-1.5 flex items-baseline gap-2 text-[15px] text-[#E4E6E9]">
        <span className="font-mono text-xs text-[#6B7178]">{n}</span>
        {label}
      </label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-[#2A2F36] bg-[#191D23] px-4 py-2.5 text-[15px] leading-relaxed text-[#F7F3EC] outline-none transition-colors placeholder:text-[#5f656c] focus:border-[#3A6E6A]"
      />
    </div>
  );
}
