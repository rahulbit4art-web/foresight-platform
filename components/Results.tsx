"use client";

import { useState } from "react";
import type { RichQuestion, Verdict } from "@/lib/schema";

/* ---------- Intro ---------- */
function Intro() {
  return (
    <div className="mb-12 rounded-2xl border border-hair bg-card/70 px-7 py-8 shadow-soft">
      <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.2em] text-teal-deep">
        Before we begin…
      </p>
      <div className="space-y-3 text-[15px] leading-relaxed text-ink">
        <p>Every great idea starts with understanding people.</p>
        <p className="text-muted">The internet can tell you what people say.</p>
        <p>
          FirstSight helps you understand what people <span className="italic">actually do</span>.
        </p>
        <p className="text-muted">
          Using patterns from real discussions, experiences, and research, we've generated a
          short set of questions to help uncover how people think, behave, struggle, and make
          decisions around your idea.
        </p>
        <p>That difference is where the best ideas are found.</p>
      </div>
      <p className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-teal-soft px-3 py-1 font-mono text-[11px] tracking-wide text-teal-deep">
        ⏱ Takes about 5 minutes
      </p>
    </div>
  );
}

/* ---------- Accordion (shared open-state by section key) ---------- */
function Chevron({ open }: { open: boolean }) {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden
      className={`transition-transform duration-300 ${open ? "rotate-90" : ""}`}>
      <path d="M3 1.5 L7 5 L3 8.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Accordion({
  sectionKey, title, openKeys, toggle, children,
}: {
  sectionKey: string; title: string; openKeys: Set<string>;
  toggle: (k: string) => void; children: React.ReactNode;
}) {
  const open = openKeys.has(sectionKey);
  return (
    <div className="border-t border-hair/70 first:border-t-0">
      <button onClick={() => toggle(sectionKey)} aria-expanded={open}
        className="flex w-full items-center justify-between py-2.5 text-left text-teal-deep">
        <span className="font-mono text-[10px] uppercase tracking-[0.15em]">{title}</span>
        <Chevron open={open} />
      </button>
      <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
        <div className="overflow-hidden">
          <div className="pb-3.5">{children}</div>
        </div>
      </div>
    </div>
  );
}

function Lightbulb() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden className="flex-none text-amber">
      <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.6.6 1 1.4 1 2.5h6c0-1.1.4-1.9 1-2.5A6 6 0 0 0 12 3Z"
        stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CategoryCard({
  cat, bullets, ckey, openKeys, toggle,
}: {
  cat: string; bullets: string[]; ckey: string; openKeys: Set<string>; toggle: (k: string) => void;
}) {
  const open = openKeys.has(ckey);
  return (
    <div className="rounded-xl border border-hair bg-card">
      <button onClick={() => toggle(ckey)} aria-expanded={open}
        className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left">
        <Lightbulb />
        <span className="flex-1 text-[13px] font-semibold text-ink">{cat}</span>
        <span className="font-mono text-[10px] uppercase tracking-wide text-faint">
          {bullets.length} findings
        </span>
        <Chevron open={open} />
      </button>
      <div className={`grid px-3.5 transition-[grid-template-rows] duration-300 ease-out ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
        <div className="overflow-hidden">
          <ul className="space-y-1 pb-3 pl-6">
            {bullets.map((b, j) => (
              <li key={j} className="flex gap-2 text-[13px] leading-snug text-muted">
                <span className="mt-1.5 h-1 w-1 flex-none rounded-full bg-teal/50" aria-hidden />
                {b}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function Findings({ q, qi, openKeys, toggle }: {
  q: RichQuestion; qi: number; openKeys: Set<string>; toggle: (k: string) => void;
}) {
  return (
    <>
      <p className="mb-2.5 text-[12px] italic leading-snug text-faint">
        What people consistently report — secondary signal, not validation. Open a category to read it.
      </p>
      <div className="space-y-2">
        {q.clusters.map((g, i) => (
          <CategoryCard key={i} cat={g.category} bullets={g.bullets}
            ckey={`u:${qi}:${i}`} openKeys={openKeys} toggle={toggle} />
        ))}
      </div>
    </>
  );
}

function QuestionBlock({
  q, n, openKeys, toggle,
}: {
  q: RichQuestion; n: number; openKeys: Set<string>; toggle: (k: string) => void;
}) {
  const qi = n - 1;
  const noSignal = q.clusters.length === 0 && q.sources.length === 0;
  const hasDropdowns = q.clusters.length > 0 || q.listenFor.length > 0;

  return (
    <li className="border-b border-hair py-7 last:border-0">
      <div className="flex gap-4">
        <span className="font-mono text-sm text-faint font-feature-num">
          {String(n).padStart(2, "0")}
        </span>
        <div className="flex-1">
          {/* Primary: the question */}
          <p className="text-[18px] leading-relaxed text-ink">{q.text}</p>

          {/* Why we ask — always visible */}
          {q.why && (
            <p className="mt-1.5 text-[13px] italic leading-relaxed text-faint">{q.why}</p>
          )}

          {noSignal && (
            <p className="mt-2 text-[12px] italic text-faint">
              No clear public signal on this yet — worth asking real people directly.
            </p>
          )}

          {/* The two collapsible sections */}
          {hasDropdowns && (
            <div className="mt-3 rounded-xl bg-teal-soft/30 px-4 py-1">
              {q.clusters.length > 0 && (
                <Accordion sectionKey="uncover" title={`What this question helps uncover · ${q.clusters.length}`} openKeys={openKeys} toggle={toggle}>
                  <Findings q={q} qi={qi} openKeys={openKeys} toggle={toggle} />
                </Accordion>
              )}
              {q.listenFor.length > 0 && (
                <Accordion sectionKey="listen" title="Listen for" openKeys={openKeys} toggle={toggle}>
                  <ul className="space-y-1">
                    {q.listenFor.map((l, i) => (
                      <li key={i} className="text-[13px] italic leading-snug text-ink/80">{l}</li>
                    ))}
                  </ul>
                </Accordion>
              )}
            </div>
          )}

          {/* Common founder pattern — always visible */}
          {q.founderPattern && (
            <div className="mt-3 border-l-2 border-amber/40 pl-3">
              <p className="text-[11px] font-medium uppercase tracking-wide text-amber">
                Common founder pattern
              </p>
              <p className="mt-0.5 text-[13px] italic leading-relaxed text-ink">
                {q.founderPattern}
              </p>
            </div>
          )}

          {/* Supporting sources — always visible */}
          {q.sources.length > 0 && (
            <div className="mt-3">
              <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.15em] text-faint">
                Supporting sources · {q.sourceCount}
              </p>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                {q.sources.map((s, i) => (
                  <a key={i} href={s.url} target="_blank" rel="noreferrer"
                    className="text-[13px] text-teal underline-offset-4 hover:underline">
                    {s.domain} →
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

/* ---------- Your Next Step (static methodology) ---------- */
function NextStep() {
  const qs = [
    "Walk me through the last time you experienced this.",
    "What happened?",
    "What was frustrating?",
    "How did you solve it?",
  ];
  return (
    <section className="rounded-2xl border border-teal/25 bg-teal-soft/40 p-7">
      <h2 className="mb-3 font-serif text-2xl text-ink">Your next step</h2>
      <div className="space-y-3 text-[15px] leading-relaxed text-ink">
        <p>
          Now take this offline. Talk to <span className="font-medium">5–8 real people</span> who
          actually experience this problem.
        </p>
        <p className="text-muted">
          The goal isn't to pitch your idea — it's to understand their experience and look for
          patterns that repeat across people.
        </p>
      </div>
      <p className="mb-2 mt-5 font-mono text-[11px] uppercase tracking-[0.15em] text-teal-deep">
        Ask things like
      </p>
      <ul className="space-y-1.5">
        {qs.map((q, i) => (
          <li key={i} className="flex gap-2 text-[14px] leading-snug text-ink">
            <span className="mt-2 h-1 w-1 flex-none rounded-full bg-teal/60" aria-hidden />
            {q}
          </li>
        ))}
      </ul>
      <p className="mt-5 border-t border-teal/20 pt-4 font-serif text-[17px] italic text-teal-deep">
        Your goal isn't to collect opinions. Your goal is to discover patterns.
      </p>
    </section>
  );
}

export default function Results({
  questions,
  verdict,
}: {
  questions: RichQuestion[];
  verdict: Verdict | null;
}) {
  const [copied, setCopied] = useState(false);
  const [openKeys, setOpenKeys] = useState<Set<string>>(new Set());

  const toggle = (k: string) =>
    setOpenKeys((prev) => {
      const next = new Set(prev);
      next.has(k) ? next.delete(k) : next.add(k);
      return next;
    });

  const copyQuestions = async () => {
    const text = questions.map((q, i) => `${i + 1}. ${q.text}`).join("\n");
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mx-auto max-w-reading px-6 pb-24 pt-12">
      <Intro />

      <section className="mb-12">
        <ul>
          {questions.map((q, i) => (
            <QuestionBlock key={i} q={q} n={i + 1} openKeys={openKeys} toggle={toggle} />
          ))}
        </ul>
        <button onClick={copyQuestions}
          className="mt-6 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper transition-opacity hover:opacity-90">
          {copied ? "Copied ✓" : "Copy all questions"}
        </button>
      </section>

      {verdict && (
        <section className="mb-8 rounded-2xl border border-amber/30 bg-amber-soft/60 p-7">
          <h2 className="mb-4 font-serif text-2xl text-ink">What the research suggests</h2>
          <div className="space-y-4 text-[15px] leading-relaxed text-ink">
            <p><span className="font-medium text-teal-deep">What shows up: </span>{verdict.whatShows}</p>
            <p><span className="font-medium text-amber">What's missing: </span>{verdict.whatsMissing}</p>
          </div>
        </section>
      )}

      <NextStep />
    </div>
  );
}
