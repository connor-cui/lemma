# Visual critic panel: combined fix list (2026-11-27)

Five critics walked the live site (lemma.math-prep.workers.dev) after the unslop polish, each through one lens:
every route, 320–1440 px, light and dark, top/middle/bottom scroll, and every interactive state they could drive.

| Lens | Score | Report |
|---|---|---|
| First impression | 7/10 | `2026-11-27_visual-critic_first-impression.md` |
| Colour | 7/10 | `2026-11-27_visual-critic_colour.md` |
| Typography | 7/10 | `2026-11-27_visual-critic_typography.md` |
| Layout | 6/10 | `2026-11-27_visual-critic_layout.md` |
| Components | 6/10 | `2026-11-27_visual-critic_components.md` |

Screenshots: `2026-11-27_visual-critic_shots/<lens>/` (about 1,850 in all).

Nothing scrolls sideways at any width; contrast passes on every static page; the base type pairing and tokens are
sound. The problems are in less-common states and where stylesheets collide.

## Fix first (bugs several critics found)

1. **Mini run bar broken** (colour, typography, layout). Two rules share `.mini-bar` (`components.css:2870` curve bar
   beats `mini.css:209`), so the bar is see-through, squeezed, and the clock wraps "14:5 / 8". Rename the curve bar
   `.mini-curve-bar`; `white-space: nowrap; flex: none` on `.mini-clock` and `.mini-bar-count`.
2. **Problem-map legend shows five identical white squares** (colour, components). `m2.css` state rules match
   `.cell.is-*` only; widen to `:is(.cell, .cell-demo).is-*`.
3. **Phone answer bar cuts feedback** to "✕ Not (A). One tr…" (first impression, typography, components).
   `components.css:~1197`: allow two lines, shorten to "Not (A) · 1 try left".
4. **Punctuation after math starts a line** (". Point E", lone "?") (first impression, typography). Build-time: wrap
   each `.katex` plus following punctuation in a nowrap span.
5. **Ask Lemma floating button** covers the logo on phones, scrolls off-screen, covers content (layout, components,
   first impression). Return it to the corner with an IntersectionObserver class toggle; `z-index` below the top bar.
6. **Leaderboard name "chud"** on the live mini board (first impression). Name blocklist/pattern in
   `/api/mini/start`; consider a report link. Owner may want that row removed now.

## Then

7. Diagnostic "I don't know" pressed+hover is unreadable (1.14:1). Add `.diag-idk.is-on:hover` rules.
8. No clear next step after a correct answer; Submit is the dimmest of three equal pills. Fill Submit once a choice
   exists, add "Next problem →", fold the two peek buttons into one quieter row.
9. Grader error state: `.btn` lacks `white-space: nowrap; flex-shrink: 0`, so buttons crush to four lines.
10. Shuffle desktop: sticky Submit block covers answer tiles (`density.css:1674`).
11. Problem map on phone/tablet hides most of each row in an unmarked side-scroller; show 5×5 blocks below 1024.
12. One status system: solved/missed/tried drawn four ways (map, progress, results strip, mini review); correct cell
    weaker than wrong on results; `--warn` and `--wrong` collide for colour-blind users.
13. Settings theme option has no focus ring (WCAG 2.4.7), `components.css:3977`.
14. Nav: no Progress link; `/progress` highlights Diagnostic; Lemma name hidden under 380 px.
15. Exams on tablet/phone: sticky bars use 28% of a small screen; answer list missing at 768.
16. Type consistency: five lede styles, timer/score/title styled differently per page, symbols (✕ ✓ → π) falling
    back to Segoe UI, mixed straight/curly quotes, raw ASCII math in bank snippets.
17. Results don't reward: same flat card for 5/5 AIME and 0/5 mini; no "Another practice mini".
18. AIME input silently changes 1000 to 100 (components, COMP report): check, this may be a grading-input bug.

## Housekeeping

- Critics submitted unranked practice answers to the live site. Grading stores nothing server-side and difficulty
  ratings are built in, so no data needs cleaning.
- Components critic saw two `msedge.exe` processes it could not identify; left alone.
