# Ask Lemma: the math tutor chatbot

Date 2026-11-22. Owner: web. A floating **Ask Lemma** button opens a chat with a competition-math tutor. It runs on Cloudflare Workers AI on the **Workers Free plan**, so it costs nothing: no paid API, no card.

## What was checked (Cloudflare docs, 2026-11-22)

Sources: developers.cloudflare.com/workers-ai/platform/pricing, /workers-ai/models, /workers-ai/models/gpt-oss-120b and /workers/development-testing.

- **Free allocation:** 10,000 neurons a day, on Free and Paid plans alike. It resets at 00:00 UTC.
- **Going over on the Free plan fails, it doesn't bill.** The pricing page says that past any limit "further operations will fail with an error"; paying for more needs an upgrade to Workers Paid. The Free plan has no paid rate and no card on file, so nothing can be charged.
- **Paid-only models:** the Kimi, GLM-5.x, DeepSeek V4 and Inkling models need Workers Paid or prepaid credits, so they are out. The tutor's allow-list (`ALLOWED_MODELS` in `apps/web/src/lib/ask.ts`) holds only models the Free plan can call.
- **Streaming:** `env.AI.run(model, { messages, stream: true })` returns a server-sent-events stream. `/api/ask` passes it through as a Worker `Response`, which the Astro Cloudflare adapter returns unchanged.
- **Local dev:** Workers AI has no local simulation; the binding is always remote. With an `ai` binding, a plain `wrangler dev` that isn't logged in **fails to start** ("Failed to start the remote proxy session ... set a CLOUDFLARE_API_TOKEN"), which was tested here. `wrangler dev --local` starts, and `AI.run` then throws "Binding AI needs to be run remotely". The tutor reports this as resting.

## Model: `@cf/openai/gpt-oss-120b`

It is the strongest math reasoner the Free plan can call. OpenAI reports gpt-oss-120b at o4-mini level on AIME 2024/2025. That puts it well ahead of QwQ-32B and the DeepSeek-R1 Qwen-32B distill, and it is cheaper than both per output token.

Neurons per million tokens (pricing page), with the cost of a typical reply. A typical reply has about 2,000 tokens in (a 1,000-token system prompt and site guide, about 300 for the problem, earlier turns and the question) and about 900 out (reasoning plus a 250-word answer; reasoning tokens are billed as output).

| Model | In / M | Out / M | Typical reply | Replies a day on 10k |
|---|---|---|---|---|
| **gpt-oss-120b (chosen)** | 31,818 | 68,182 | ≈ 125 neurons | **≈ 80** |
| gpt-oss-20b | 18,182 | 27,273 | ≈ 61 | ≈ 160 |
| qwen3-30b-a3b-fp8 | 4,625 | 30,475 | ≈ 55 (it thinks for longer) | ≈ 180 |
| qwq-32b | 60,000 | 90,909 | ≈ 255 (long thinking) | ≈ 40 |
| deepseek-r1-distill-qwen-32b | 45,170 | 443,756 | ≈ 750 | ≈ 13 |

- **Worst case per reply:** about 5,000 tokens in (a full 12,000-character history, the guide and a long problem) plus the 1,536-token output cap comes to about 265 neurons, so about 38 replies a day.
- **In chats:** a typical four-question conversation costs about 500 neurons, so **about 20 conversations a day** fit in the free allocation.
- **Switching models:** set the `TUTOR_MODEL` Worker variable to `@cf/openai/gpt-oss-20b`, which gives about twice the replies for weaker math. Only allow-listed models are accepted.

## How it works

- **`POST /api/ask`** (`apps/web/src/pages/api/ask.ts`, logic in `apps/web/src/lib/ask.ts`). The body is `{ messages: [{role: 'user'|'assistant', content}], problemId? }`.
  - **Checks:** same-origin only, JSON only, a 32 KB body cap, no duplicate keys, and zod-strict validation. It allows 1–16 messages, each 1–2,000 characters, 12,000 characters in total. The last message must be the user's. `problemId` must match `^[a-z0-9]+(-[a-z0-9]+)+$`.
  - **What the model sees:** the system prompt plus the latest 8 messages.
  - **Rate limit:** the `ASK_RL` binding allows 4 replies a minute per client, keyed `ask:<CF-Connecting-IP>`, the same approach as `API_RL` on `/api/grade`. The binding works per minute only, so there is no per-IP daily cap. A single visitor could still spend the day's allocation in about 20 minutes. That costs nothing; the tutor just rests until 00:00 UTC.
  - **Replies:** they stream back as SSE in Lemma's own format: `data: {"t": "..."}` chunks, then `event: done` or `event: error` with `{message}`. The relay reads classic `{response}`, OpenAI `choices[].delta.content` and Responses-API chunks. It never forwards `reasoning_content`, and it strips a leading `<think>` block (QwQ and Qwen3). If the binding doesn't stream, the reply is one JSON `{reply}`.
  - **Errors, in plain words:**
    - No binding, or local dev: 503 `off` ("The tutor is resting: it isn't switched on…").
    - Free allocation used up (error 4006 and kin): 503 `resting`, "The tutor is resting until tomorrow…", with `Retry-After` set to 00:00 UTC.
    - Anything else: 502.
- **Problem context:** `problems.json` is 135 MB, far over a Worker's size limit, and a compact build-time map would be about 7 MB, still too big. So the Worker reads the built page from its own static assets through the `ASSETS` binding: `/p/<id>`, or the round page for inline tournaments (`/exams/<contest>/<exam>`, panel `question-<n>`). It turns the statement and choices back into text plus TeX from the KaTeX `<annotation>` tags (`apps/web/src/lib/problem-text.ts`). The text is capped at 4,000 characters. A missing page means no context, and the tutor still answers.
- **No answer key:** `ask.ts`, `problem-text.ts`, `tutor-prompt.ts` and the route never import `keys.generated.ts`; a unit test checks this. The pages it reads carry no answers. The prompt tells the model it has no key, never to confirm or deny a guessed answer, to start with hints, and to give a full solution only when asked.
- **System prompt** (`apps/web/src/lib/tutor-prompt.ts`): the tutor rules plus a compact site guide. The guide covers what Lemma is, its pages and features, scoring (AMC 10/12 6 / 1.5 / 0; AMC 8 and AIME one point each; AIME integers 0–999) and that progress stays on the device. It is built from the real pages and `docs/m2/CONTRACTS.md`. It runs to about 1,000 tokens, and every one is billed on each reply, so keep it short.
- **Island** (`apps/web/src/islands/MathChat.tsx`, mounted once in `Base.astro` with `client:idle`):
  - **The button:** a small launcher. The panel (`islands/chat/ChatPanel.tsx`), the Markdown-lite renderer (`lib/chat-md.ts`) and KaTeX's JS and CSS (self-hosted from the `katex` package, never a CDN) load by dynamic import on first open. First-load JS grows only by the launcher, which keeps the 35 KB budget. This hasn't been measured, because the site build wasn't run here.
  - **Problem id:** on `/p/<id>` pages the id comes from the path at build time.
  - **During exams:** the island is hidden and inert while `[data-testid="split-exam"]` is in the page, or while a timed answer sheet's `[data-testid="timer"]` is counting. A MutationObserver re-checks, closes the panel if an exam starts, and a click re-checks too.
  - **The panel:** a native modal `<dialog>`. The page behind is inert, Tab and Shift+Tab wrap, and Escape closes it. Focus returns to the button. Controls have labels, and the conversation is a `role="log"` with `aria-busy` while a reply streams. It is a bottom sheet on phones and a 440 px side panel from 840 px. Styles are in `styles/chat.css`.
  - **CSP:** no inline scripts or styles of its own; KaTeX's style attributes are already allowed through `style-src-attr`. `connect-src 'self'` covers `/api/ask`, so `public/_headers` needs no change; it sets no connect-src.
  - **Storage:** the chat lives in page memory only. Questions go to Cloudflare Workers AI and the panel says so.
- **Config:**
  - `wrangler.jsonc` gains `"ai": { "binding": "AI" }` and the `ASK_RL` rate limit (namespace 1003; 1004 for `env.preview`, which repeats both).
  - `astro.config.mjs` sets `remoteBindings: false` on the adapter, so `astro dev` doesn't demand a login.
  - `pnpm preview`, the Playwright web server and Lighthouse now run `wrangler dev --local`, so they keep working without a Cloudflare account. `pnpm preview:ai` is the old command, for real AI calls once logged in.

## Tests

`apps/web/test/ask.test.ts` runs vitest with a mocked `AI` binding and a mocked `ASSETS` fetcher. It covers:
- validation and limits, same-origin, and the 429;
- the "resting" and "off" errors;
- the SSE relay over three chunk shapes, with reasoning hidden;
- the JSON fallback and the model allow-list;
- problem text in the system prompt;
- the no-keys import check;
- the Markdown-lite escaping and math.

## What the user does on deploy

1. Create a free Cloudflare account, without adding a payment method, and run `wrangler login`. Workers AI is on by default; the `AI` binding needs no setup.
2. Deploy as usual. The adapter copies the `ai` and `ratelimits` bindings into `dist/server/wrangler.json`. On first deploy, check that the `ASK_RL` namespace ids (1003, 1004) don't clash with others on the account.
3. Optional: watch neuron use in the dashboard under AI > Workers AI. If the tutor rests too early in the day, set `TUTOR_MODEL=@cf/openai/gpt-oss-20b` in the Worker's variables.
4. To keep it free, stay on the Workers Free plan. On Workers Paid, use beyond 10,000 neurons a day is billed at $0.011 per 1,000 neurons, and the limit no longer protects you.
