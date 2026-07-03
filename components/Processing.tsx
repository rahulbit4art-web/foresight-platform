"use client";

export interface Step {
  message: string;
  done: boolean;
}

export default function Processing({ steps }: { steps: Step[] }) {
  return (
    <div className="mx-auto max-w-reading px-6 py-16">
      <p className="mb-8 font-mono text-xs uppercase tracking-[0.2em] text-faint">
        Working
      </p>
      <ul className="space-y-4">
        {steps.map((s, i) => {
          const active = !s.done && i === steps.length - 1;
          return (
            <li key={i} className="flex items-start gap-3">
              <span
                className={`mt-1.5 inline-flex h-2 w-2 flex-none rounded-full transition-colors ${
                  s.done
                    ? "bg-teal"
                    : active
                    ? "animate-pulse bg-amber"
                    : "bg-hair"
                }`}
                aria-hidden
              />
              <span
                className={`text-[15px] leading-relaxed ${
                  s.done ? "text-muted" : "text-ink"
                }`}
              >
                {s.message}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
