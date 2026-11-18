# AMC Problem Trainer

A free, ad-free training site for AMC 8, AMC 10, AMC 12 and AIME students, planned to extend to USAJMO/USAMO. It works without an account, runs on Cloudflare's free tier, and is built around explainable adaptive training: every recommendation shows the evidence behind it, and students can override it.

**Status: blueprint complete, implementation not started.** The build waits for approval of the final blueprint.

## What's here

| Path | What it is |
|---|---|
| `START_HERE.md` | Reading order and next steps |
| `docs/blueprint/final_blueprint.md` | **The final recommended blueprint (Version 2).** Self-contained, so a coding agent can build from it |
| `docs/blueprint/initial_proposal.md` | Version 0, the first full proposal |
| `docs/blueprint/refinement_1.md` | Round 1 technical and scientific critique (45 findings), with dispositions |
| `docs/blueprint/version_1.md` | Version 1, revised after Round 1 |
| `docs/blueprint/refinement_2.md` | Round 2 product and UX critique (24 findings), with dispositions |
| `reports/Competition math trainer research.md` | Research report combining all eight research tracks |
| `research_notes/Competition math trainer research/` | Cited research notes, one file per track |

## Key constraint

The MAA owns the text of AMC and AIME problems. Until it grants written permission, the site doesn't host MAA or AoPS problem text. Students read problems from their own copy (paper, their own PDF, LIVE or the AoPS wiki). The site provides the answer sheet, grading, pacing, review, difficulty ratings and adaptive sets. Full on-screen problems are limited to originals we write. See §5 of the final blueprint. Nothing here is legal advice.

## Planned stack

Astro (static) + Preact islands + TypeScript, one Cloudflare Worker, D1, build-time KaTeX with DOMPurify, and offline Python for difficulty calibration. Setup commands are in §18 of the final blueprint and will be added here once the first milestone exists.
