# FirstSight

A first read on a rough idea. Type one sentence, and within a few minutes get:

1. **Discovery questions** — 5–9 behavior-focused questions (from the Universal Customer Discovery framework), questions-first so you know what to ask five real people, each with a one-line "why."
2. **Signal under each question** — recurring themes from real public web discussion, with honest source counts and links to the actual pages. Questions with no signal are flagged as gaps worth asking about directly.
3. **An honest next step** — what the discussion shows, what's conspicuously missing, what to ask this week.

FirstSight is **secondary signal, not validation.** It never claims web chatter equals talking to customers. Its job is getting you from "vague idea" to "I know what to ask, and I already have some signal" fast — then handing the real validation back to you.

---

## Quick start (no API keys)

Ships in **mock mode** so you can see the full experience immediately:

```bash
npm install
copy .env.example .env.local   # Windows (use: cp on macOS/Linux)
npm run dev
```

Open http://localhost:3000. Mock data shows the same questions every time — that's expected; live mode generates fresh results per idea.

## Live mode (Grok)

The only credential FirstSight needs now is an xAI key. In `.env.local` set `FIRSTSIGHT_MOCK=0` and fill in:

```
LLM_API_KEY=...            # from console.x.ai
LLM_BASE_URL=https://api.x.ai/v1
LLM_MODEL_SMART=grok-4.3
LLM_MODEL_FAST=grok-4-1-fast
```

Confirm the current model names in the xAI console — they change.

---

## Why Grok-only (and not Reddit)

The original plan used the Reddit API. Reddit's **Responsible Builder Policy** now requires approval before any Data API access and **express written approval for commercial use**, steering free builders toward on-Reddit "Devvit" apps that don't fit an external web product. So Reddit is gated for a paid product.

Instead, web research runs through **Grok's web search** (xAI Agent Tools API). Sources are the open web — forums, blogs, Q&A sites, and publicly indexed Reddit/HN pages — rather than the Reddit API. Same product, broader sources, no API-approval blocker.

Two honesty guarantees survive the switch:

- **Findings are grounded, links validated.** Each question's findings come from a real web_search; source links are checked against the citations Grok returned (`collectCitations` in `lib/research.ts`). If no citations come back, no findings are shown.
- **Links are never invented.** Every source URL is validated against the citations Grok actually returned (`collectCitations` in `lib/research.ts`); unverifiable URLs are dropped.

---

## Architecture

```
Idea
 └─ A  parseIdea        (Grok)  → problem, target user, maybe a clarifying Q
 └─ B  generateQuestions(Grok)  → 5-7 behavior-focused questions (text + why)
 └─ C  researchQuestion (Grok web_search, ONE PER QUESTION, in parallel)
        → affinity clusters of recurring findings + reflection prompts + citations
 └─ D  (plain code)     → validate source links vs. real citations; confidence by count
 └─ E  buildVerdict     (Grok, from the synthesized findings)
```

**Cost note:** each question runs its own web search, so one analysis is ~6 web-search
tool calls, not one. Searches run in parallel to bound latency, but the per-analysis
cost is ~6x a single-search design. A per-user cap on the free tier is required before launch.

The pipeline (`lib/pipeline.ts`) is one async generator streaming live events to the browser over Server-Sent Events, so the processing screen reflects real work.

### Layout

```
app/page.tsx              landing · input · clarify · processing · results
app/api/analyze/route.ts  SSE endpoint driving the pipeline
lib/pipeline.ts           stages A–E + deterministic aggregation
lib/research.ts           per-question Grok web_search + affinity synthesis + citation grounding
lib/llm.ts                provider-abstracted Grok client + JSON validation
lib/discovery-framework.ts  question + verdict system prompts
lib/schema.ts             zod schemas / shared types
lib/mock.ts               canned data + mock streaming
components/                Processing, Results
```

---

## Open items before charging

- **Verify the live web-search path on a real key.** This sandbox can't reach api.x.ai, so `lib/research.ts` is written to xAI's current Agent Tools API but the exact citation field may need a one-line tweak on first real run. Mock mode is fully working; live mode is "verify then ship."
- **Cost.** Agent Tools requests bill for both tokens and tool invocations, so each live analysis costs more than a plain completion. Cap analyses-per-user on the free tier.
- **Rate-limit the analyze endpoint** before it's public — it spends money per request.
- **Sampling bias.** Web discussion over-represents certain people and complaints; the verdict says so, and shouldn't be read as market truth.

## Next milestones

Rate limiting, auth + saved projects, PDF/share export, and a per-run cost cap for the free tier.
