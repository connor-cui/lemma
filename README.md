# Lemma

A free practice site for the AMC 8, AMC 10, AMC 12 and AIME math competitions, designed and built by Connor Cui.

**Try it:** [lemma.math-prep.workers.dev](https://lemma.math-prep.workers.dev)

Good competition practice is often expensive or scattered across old PDFs. Lemma puts it in one free place, with no ads and no account.

## Highlights

- **Live and free.** Designed, built and shipped end to end by one student, with no ads and no account.
- **More than 16,000 problems,** from AMC 8 through the IMO plus college tournaments, in one library.
- **Adaptive training that explains itself.** A diagnostic places each student, and every recommendation shows the
  reason it was chosen.
- **Its own content engine.** Animated math-puzzle reels are rendered on GitHub Actions and published to Instagram on
  a schedule.
- **Tested like production software:** unit tests, browser tests and Lighthouse CI on every pull request.

## What it does

- **More than 16,000 past problems** from the AMC, AIME, USAJMO, USAMO and IMO, plus college tournaments such as HMMT and PUMaC.
- **Practice your way:** one problem at a time, or a full timed exam.
- **Recommendations that explain themselves.** A short diagnostic finds your level, and every suggested problem says why it was picked.
- **A problem map** for choosing by topic yourself.
- A problem of the day, a shuffle mode and a progress page.
- Works offline. Progress stays in your browser, and a transfer code moves it to another device.

## How it's built

| Part | Tools |
|---|---|
| Site | Astro, Preact islands, TypeScript |
| Server and data | One Cloudflare Worker with a D1 database |
| Math | KaTeX, rendered at build time |
| Tests | Vitest, Playwright, Lighthouse CI |

## Repository layout

| Path | What it holds |
|---|---|
| `apps/web/` | The site |
| `packages/` | Shared code: content schema, core logic, database, rendering and the problem viewer |
| `e2e/`, `fixtures/` | End-to-end tests and test data |
| `docs/blueprint/` | The design blueprint and its two rounds of critique (`final_blueprint.md` is the current one) |
| `reports/`, `research_notes/` | Research behind the design, and reviews of the live site |
| `social/` | Math-puzzle reels for the [@lemma_math_prep](https://www.instagram.com/lemma_math_prep/) Instagram account |
| `ops/` | Scheduling and publishing helpers |

## Run it locally

Needs Node.js and pnpm.

```
pnpm install
pnpm dev        # build the content and start the site
pnpm test       # unit tests
pnpm e2e        # browser tests
pnpm lint
```

## Problem text

Contest problems belong to their original publishers. The MAA owns the text of AMC and AIME problems.

## AI use

AI agents help with testing, visual review and drafts. Connor approves every deployment and public post.
