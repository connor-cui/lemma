# Exemplar sites: measured reference for the trainer redesign

Measured 2026-11-18 with Playwright 1.65 (headless Chromium) at 1440 × 900 and 390 × 844 (mobile UA, touch), plus `prefers-color-scheme: dark` emulation at 1440. Pages, all public and signed out:

| Site | Pages |
|---|---|
| Stripe | stripe.com home; docs.stripe.com/payments/accept-a-payment |
| Linear | linear.app home |
| Vercel | vercel.com home |
| Notion | notion.com home; notion.com/help/start-here |
| Brilliant | brilliant.org home; brilliant.org/wiki/triangle-inequality (public problem with figure, KaTeX and "Reveal the answer") |
| Khan Academy | a geometry exercise (`…/e/relate-ratios-in-right-triangles`, guest mode) and an article (`…/a/special-right-triangles-review`) |
| Duolingo | duolingo.com marketing home |

Every number is a computed style read from the live DOM (`getComputedStyle`, `getBoundingClientRect`). "Share" figures count characters of visible text per style, so they show what readers actually see, not how many elements exist. Contrast is WCAG 2.x. Colour-blindness checks use the Machado 2009 deuteranopia/protanopia matrices. No text, images or fonts from these sites are in this repo. Scripts and screenshots stayed in the session scratchpad.

**What I did not do.** I did not sign in, did not submit any answer (Khan's *Check* stayed unclicked), and on cookie banners I picked "strictly necessary" or left them alone. So the Khan "selected" state is measured, but the correct and incorrect states of Khan, Brilliant lessons and Duolingo lessons are **not** measured here. Where section 3 mentions them, it says so.

Sibling reference: `docs/design/references/apple.md` (same method, Apple). Current trainer tokens: `apps/web/src/styles/tokens.css`. Current layout contract: `docs/design/layout-spec.md`. These recommendations are meant to refine those files, not replace the layout spec.

---

## 1. Per site: what makes it look excellent

### Stripe (marketing)

1. **One light-weight face, used everywhere.** Söhne variable at weight 300 carries 80% of visible text (11,118 of 13,848 characters). Headings are 300 too. Hierarchy comes from size and colour, not weight. Two weights in total (300, 400).
2. **Tight display, tracking about −0.02 em.** H1 48/55.2 (1.15), −0.96 px (−0.020 em). H2 32/35.2, −0.64 px (−0.020 em). H3 26/29.1, −0.26 px (−0.010 em). On phones: H1 34/35 (−0.010 em), H3 20/24. Body 16/22.
3. **Three navy-tinted inks, not black and greys.** #061B31 (17.4:1 on white) for headings, #50617A (6.3:1) for body, #64748D (4.75:1) for de-emphasis. These three take 77% of text. No pure black.
4. **One accent, restricted to actions.** #533AFD on primary buttons (white text 6.19:1) and link text. It is 4% of the text. Secondary buttons are white with a 1 px #B9B9F9 border and accent text.
5. **Borders, not shadows, define surfaces.** 53 elements have a 1 px #E5EDF5 border and only about 10 have shadows, all soft (`0 15px 35px rgba(23,23,23,.08)`, `0 3px 6px rgba(23,23,23,.06)`). Radii are small: 4 px (68 elements), 6 px (53). Buttons are 4 px radius, 40 px tall in the nav and 48 px in the hero (44 px on phones), with 20–24 px horizontal padding. Container 1232 px at 1440; 358 px at 390 (16 px gutters). Flex gaps come from 4/8/16/32/64. No dark mode.

### Stripe docs (dense reading)

1. **Three columns with fixed rails.** Left nav ends at x = 280 (≈ 256 px of links + rule). The article runs about 800 px wide (paragraphs 799 px at 1440). A right-hand "On this page" list starts at x = 1175, about 185 px wide, 14 px text, with the active entry in accent. On phones it collapses to one 342 px column (24 px gutters).
2. **Generous body leading for reading.** Paragraphs 16/26 (1.625) in #3C4257 (9.96:1). Secondary text 14/20 in #414552. UI chrome uses 14 px.
3. **A strict, small heading ladder.** H1 32/40 w700. Subtitle 24/32 w400 directly under it. Section H2 21 w700. H3 16/24 w600. Small label H4 12/16 w600 ("Note", "Not a developer?"). Weight carries the hierarchy here, unlike the marketing site.
4. **Callouts are a left rule, not a box.** A note is a 2 px grey left rule, a 12/16 w600 title and 14/20 body text, with no fill and no border-radius. Code is Menlo 13/19 on a dark navy panel.
5. **Ring shadows instead of borders on controls.** Controls are 28–32 px tall, radius 6–8 px, drawn with `box-shadow: 0 0 0 1px #D4DEE9, 0 1px 1px rgba(16,17,26,.16)`. A ring does not change layout size when its thickness changes, which suits selected or focus states. The selected tab in a segmented control gets an accent ring. Hairlines are #D4DEE9 and #E3E8EE.

### Linear

1. **Dark-native, with four text tiers.** Background #08090A, raised surfaces #0F1011. Text #F7F8F8 (headings), #D0D6E0 (13.6:1, body), #8A8F98 (6.1:1, secondary), #62666D (meta). Secondary grey is the most common text colour on the page, which makes it feel calm.
2. **Inter at non-default variable weights.** 400 for body, 510 for headings and buttons, 590 for small titles. Headings sit between regular and semibold, not at bold.
3. **Very tight display.** H1 64/64 (1.0), −1.408 px (−0.022 em). H2 48/48, −0.022 em. H3 20/26.6, −0.012 em. On phones: H1 38/41.8 (−0.022 em), H2 24/31.9 (−0.012 em).
4. **Product-sized text.** 85% of visible text is 12–15 px (13 px is the most common). Body paragraphs are 15/24 and 14/21. It reads like an app, which is why the screenshots of the product UI fit in so well.
5. **Translucent hairlines.** 66 elements have `1px solid rgba(255,255,255,.08)` borders. Shadows are rings (`0 0 0 1px rgba(0,0,0,.2)`) or inset highlights. Buttons are pills (9999 px) at 32 px (nav, 13 px text) and 44 px (hero, 16 px). The primary button is light grey #E5E5E6 with dark text, so there is no brand colour on the call to action. The accent #5E6AD2 shows on about 2 elements. Container 1344 px (48 px margins); 358 px on phones. Gaps are small: 4, 6, 8, 12.

### Vercel

1. **Monochrome with one link blue.** Background #FAFAFA, ink #171717, secondary #4D4D4D (8.1:1). The only colour is #0070F3/#0072F5 on links. The primary button is ink-filled.
2. **The most extreme display tracking in the set.** Geist H1 64/64 at −3.84 px (−0.060 em), weight 400. H2 56/56, −0.060 em, weight 450. On phones: H1 48/56, H2 32/40 (−0.050 em). Lead text 24/32 w450. This works for a geometric grotesque at 48 px and up and would be too much for Plex Sans.
3. **Follows the system theme.** With dark emulation the body switches to #000000 and text to #EDEDED.
4. **Two button shapes, two sizes.** Nav buttons are 32 px tall, radius 6 px, 14 px w500, 6 px padding. Hero buttons are 40 px pills, 16 px w500, 12 px padding. 45 elements use 6 px radius.
5. **Wide container, wide gutters.** 1392 px at 1440 (24 px margins), 342 px at 390 (24 px gutters). Weights 400/450/500.

### Notion (marketing and help)

1. **Very big, very tight headline over a quiet page.** H1 96/100 w600, −4.6 px (−0.048 em). H2 54/56 w700, −0.035 em. On phones: H1 42/48 (−0.036 em), H2 32/40 (−0.023 em). Body 16/24, lead 20/28.
2. **Black at reduced opacity for text tiers.** rgba(0,0,0,.95) headings, .90 body, .54 secondary, plus a warm grey #615D59. Section fills are warm off-white #F9F9F8.
3. **One blue button, one pale blue button.** Primary #0075DE (white 4.57:1), radius 8 px, 36–38 px tall, padding 4–6 / 14–15 px, 16 px w500. Secondary #E6F3FE with #005BAB text. Pills only for the language picker.
4. **Barely-there elevation.** Cards have radius 12 px and 1 px rgba(0,0,0,.1) borders. Shadows are four stacked layers, each at alpha 0.01–0.03 (`0 0.175px 1.04px`, `0 0.8px 2.9px`, `0 2px 7.8px`, …), so cards lift without a visible shadow edge.
5. **Help centre reading layout.** A 280 px left rail (search box at the top, 16 px items, chevrons), an article column of at most 804 px, H1 42/48 w700 (−0.036 em; 26/32 on phones), body 16/24 at .90 black, H3 18/28 w700. A small caps eyebrow ("In this help doc", 11–12 px, letter-spaced) introduces the summary, and the page ends with a "was this helpful" pair of 49 px outline buttons (radius 5 px, 1 px rgba(0,0,0,.08)).

### Brilliant (marketing and public wiki problems)

1. **A serif display face over a sans body.** Headlines are CoFo Robert (serif) w500: H1 54/59.4 (−0.0185 em), H2 44/48.4; on phones 36/39.6 and 32/35.2. Subheads and body are CoFo Brilliant (sans): H3 30/37.5, body 16/24. Mixing a serif for display with a sans for UI is the same idea as the trainer's serif statements and sans chrome.
2. **Pills for choosing, with black as "selected".** The topic switcher is 46 px pills (40 px on phones), 1 px #E4E4E4 border, `0 4px 10px rgba(0,0,0,.05)`, grey text. The selected pill is solid black with white w500 text. Selection is shown with ink, not with the brand green.
3. **Tactile primary button.** The green CTA (#29CC57) has a 4 px hard ledge below it (`box-shadow: 0 4px 0 #15B441`), and the secondary has a grey ledge (#DCDAD8). It reads as a physical key. **But** white on #29CC57 is 2.13:1, which fails WCAG.
4. **Reading pages are narrow and loose.** The wiki article column is 768 px. Body text 16/27.2 (1.7). H1 30/37.5 w700, H2 24/30, a problem title as H3 20/25 w700. KaTeX renders at 19.36 px, i.e. its default 1.21 em. Figures sit above the question, with a small grey "not drawn to scale" caption beside the figure. Links #456DFF.
5. **Answer reveal is plain.** A problem ends with a "Reveal the answer" button: 14 px, 39 px tall, radius 8 px, white with a 1 px rgba(0,0,0,.1) border, padding 8/16. Pressing it replaces the button with one 16/24 line, "The correct answer is: **11**", the number in bold. No colour, no animation. The wiki follows the system theme (dark: #141414 background, white text). The marketing home does not. Weak point: lead text at rgba(0,0,0,.4) is 2.85:1.

### Khan Academy (exercise and article)

1. **Exercise layout: content rail plus one problem column.** At 1440 a 380 px lesson card sits on the left. The problem column is 576–592 px, left-aligned, starting at x ≈ 633. The figure is centred above the question, then the question (Lato 16/20), then "Choose 2 answers:" and the choices. On phones it is one column, figure first.
2. **Choices are rows, not cards.** Each choice is a full-width row (576 × 64–81 px, padding 16 px, radius 8 px) separated from the next by a hairline. There is no box around each choice. A 32 × 32 letter badge (radius 4 px, 2 px #5F6167 border, 12 px letter) sits on the left, and the math or text sits to its right at body size. MathJax renders at 19.2 px (1.2 em of 16).
3. **Selected = filled badge.** Clicking a choice fills the badge with #1865F2 and turns the letter white, plus a double focus ring (2 px white, then 2 px #5753FA). The row itself does not change colour.
4. **A sticky bottom action bar.** 66 px tall, white, on desktop and phone. From left: a tools icon, a restart icon, a progress label "Do 4 problems" with four hollow 8 px dots, a *Skip* text button and a *Check* button (130 × 40, radius 4 px). *Check* is grey #B8B9BB until something is selected, then #1865F2 (white 5.02:1).
5. **Article reading.** Column 688 px, body Lato 16/24 in #21242C (15.5:1), H1 28/32 w700, small caps course label 12/16 w700 with +0.6 px tracking. Radius 4 px is used on 128 elements. Weak point: sign-up and donation panels pushed the exercise below the fold at 1440 × 900 and 390 × 844 until they were closed.

### Duolingo (marketing)

1. **Two brand faces, both heavy.** "feather" display at 48–64 px w700 in bright green #58CC02, and "duolingo-sans" body at 17/24. 64% of text is weight 700.
2. **Chunky keys.** Buttons are 50 px tall, radius 12 px, 15 px w700 uppercase, 2 px borders, with a darker bottom ledge (the same physical-key idea as Brilliant, thicker).
3. **Narrow container, lots of air.** 988 px at 1440 with the hero split into illustration and a 480 px column. 345 px at 390.
4. **Mascot and illustration carry the brand,** not the UI chrome, which is white with grey #777777 text.
5. **Accessibility costs.** White on #58CC02 is 2.09:1, body #777777 on white is 4.48:1 (just under AA), uppercase w700 buttons are slower to read. Fine for a playful brand. Wrong signal for a serious trainer.

---

## 2. Cross-site consensus (what most of them share)

| Topic | Consensus | Evidence |
|---|---|---|
| **Body text** | 16 px, line-height 1.5 (24 px) for UI copy. Reading pages go to 1.6–1.7. | 16/24: Linear, Vercel, Notion, Brilliant, Khan. Reading: Stripe docs 16/26 (1.625), Brilliant wiki 16/27.2 (1.7). |
| **Small/UI text** | 13–15 px for nav, buttons, tables and meta; 12 px only for caps labels. | Linear 13 px most common; Stripe docs 14 px chrome; Notion 14 px nav; Khan 12 px caps label. |
| **Display leading** | 1.0–1.15. | Linear 1.0, Vercel 1.0, Notion 1.04, Brilliant 1.1, Stripe 1.15. |
| **Heading tracking** | Negative, growing with size: about −0.01 em at 20–26 px, −0.02 em at 32–64 px. Zero at 16 px and below. Only Vercel (−0.06) and Notion (−0.035 to −0.048) go further, with fonts built for it. | Stripe −0.020/−0.010; Linear −0.022/−0.012; Brilliant −0.0185. |
| **Heading weight** | Medium (500–600), not bold, for display. Bold (700) only in documentation ladders. | Stripe 300, Linear 510, Vercel 400–450, Brilliant 500, Notion 600–700, Stripe docs/Khan 700. |
| **Weights per page** | 2–3. | Stripe 2, Linear 3 main, Vercel 3, Brilliant 2, Notion 3. |
| **Type scale** | Small steps at the bottom, big jumps at the top. Roughly 12 · 13 · 14 · 16 · 20 · 24 · 32 · 48 · 64. Phones cut display sizes by 30–40% and leave body text alone. | Stripe 48→34 (−29%); Linear 64→38 (−41%); Notion 96→42; Brilliant 54→36 (−33%); Vercel 64→48. |
| **Ink** | Never pure black. Three or four text tiers: heading ≈ 16–17:1, body 9–15:1, secondary 5–7:1, meta ≥ 4.5:1. | Stripe #061B31/#50617A/#64748D; Linear #F7F8F8/#D0D6E0/#8A8F98; Vercel #171717/#4D4D4D; Notion α .95/.90/.54; Khan #21242C. |
| **Accent** | One accent, under 5% of text, only on actions and links. Many put the primary CTA in ink (no brand colour). | Stripe accent 4% of text; Linear 2 accent elements; Vercel links only; Brilliant/Linear/Vercel ink or neutral primary buttons. |
| **Surfaces** | 1 px hairline borders or rings at 1.1–1.6:1 against the page; shadows only for floating things (menus, dialogs, sticky panels), and very soft. | Stripe 53 borders vs ~10 shadows; Linear 66 translucent borders; Notion α .1 borders + α ≤ .03 shadows; Stripe docs rings. |
| **Radius** | 4–8 px for controls, 8–12 px for cards, pills only for chips/toggles or as a brand choice. | Stripe 4/6; Stripe docs 4/6/8; Notion 8/12; Vercel 6; Khan 4/8; Linear 8/12 + pills. |
| **Button height** | 32–40 px desktop for normal buttons, 44–48 px for the main CTA and on phones. Horizontal padding 12–24 px. Text 14–16 px w500. | Stripe 40/48/44; Linear 32/44; Vercel 32/40; Notion 36–38; Khan 40; Brilliant 46–48. |
| **Spacing** | A 4 px base. Gaps of 4/8/12/16/24/32 inside components; 48–64 px between blocks; 96+ px between landing sections. | Flex/grid gaps measured: Stripe 8/16/32/64, Linear 4/6/8/12, Notion 8/12/16/24. |
| **Reading measure** | Article columns of 690–800 px at 16 px (≈ 75–90 characters). Problem/exercise columns are narrower: 576–768 px. | Khan exercise 576–592, Khan article 688, Brilliant wiki 768, Stripe docs 799, Notion help 804. |
| **Docs layout** | 256–280 px left rail, ≈ 800 px article, optional 180–220 px right "on this page" list. Collapses to one column on phones. | Stripe docs, Notion help. |
| **Page container** | 1110–1392 px marketing containers at 1440, i.e. 24–165 px side margins. | Stripe 1232, Linear 1344, Vercel 1392, Notion 1252, Brilliant 1110–1240, Duolingo 988. |
| **Phone gutters** | 16 px (Stripe, Linear, Notion) or 24 px (Vercel, Stripe docs). | 358 px and 342 px columns at 390. |
| **Dark mode** | Not universal. Products and docs are more likely to support it than marketing pages. When present, the background is near-black (#08090A–#141414), not mid-grey, and text is off-white. | Linear (dark-native), Vercel and Brilliant wiki follow the system. Stripe, Notion marketing, Khan, Duolingo: light only. |
| **Icons** | Few, monochrome, `currentColor`, sized to the text (16–20 px), never decorative clutter in reading areas. | Visual inspection of all pages; colourful illustration appears only in marketing heroes (Brilliant, Duolingo, Khan). |
| **Contrast failures** | The playful learning brands fail on their own primary colour: Brilliant CTA 2.13:1, Duolingo CTA 2.09:1, Duolingo body 4.48:1, Brilliant lead 2.85:1. The calm sites all pass. | Computed. |

---

## 3. Learning products: problem, choices, feedback, progress, results

### 3.1 What they do

**One problem per view, figure first.** Khan and Brilliant both put the diagram above the question, centred in the problem column, then the question, then the choices. The column is narrow (Khan 576–592 px, Brilliant 768 px) even on a 1440 screen.

**Choices as wide rows with a letter badge.** Khan uses hairline-separated full-width rows with a 32 px square badge (A, B, C…) and the expression at body size. The whole row is the hit target (≥ 64 px tall). Brilliant's choosing control (outside problems) is a pill row where the chosen one turns solid black.

**Selection is a different state from feedback.** Selecting fills the badge (Khan: blue fill, white letter; Brilliant: black pill). Nothing turns green or red until the learner presses *Check*.

**The commit button lives in a fixed place.** Khan's 66 px sticky bar holds *Check* at the bottom right on every width. It is disabled grey until a choice exists, then turns accent. *Skip* is a quiet text button next to it, not a second filled button.

**Reveal is explicit and plain.** Brilliant's wiki puts a neutral outline button, "Reveal the answer", at the end of each problem, and replaces it with one sentence in body text with the answer in bold.

**Progress is a count and a few dots.** Khan's bar says "Do 4 problems" with four 8 px hollow dots that fill as you go. No percentages, no bar animation.

**Not measured here (from general product knowledge, not this session):** Duolingo and Brilliant lessons show feedback as a coloured panel that slides up from the bottom (green with a short praise word, or red with the correct answer), with sound and, in Duolingo, hearts, XP, streaks and celebratory animation. Khan shows a short "correct"/"not quite" message in the bottom bar and changes *Check* to *Next question* or *Try again*. Treat these as descriptions to verify before quoting them as measurements.

### 3.2 Copy in spirit

- **Narrow problem column**, figure above or beside the stem. The trainer's `--measure` 64ch and `--col-main` 38rem (608 px) already sit in the Khan/Brilliant band.
- **Row choices with letter badges**, the whole row clickable, math at statement size. AMC uses A–E. The badge is the AMC bubble.
- **Selected ≠ correct.** Show selection in ink (Brilliant) so that blue stays free for "correct". See 4.2 for why this matters with the trainer's colour-blind-safe pair.
- **One fixed commit position.** The layout spec's sticky phone bar is right. Keep *Submit* in the same spot in every state, disabled until there is a selection, as Khan does.
- **Plain reveal sentence**, as Brilliant: "Answer: **(C) 14**". Then the solution below, in the reading column.
- **Progress as counts.** "12 of 25 answered", "Problem 7 of 25". Thin bars at most.
- **Feedback in place.** Mark the choice itself (✓ or ✕ on the badge, a light wash on the row) and write one line of text. Never a modal, never a toast over the choices.

### 3.3 Do not copy (for 13–18-year-old competition students)

- **XP, streaks, hearts, leagues, leaderboards, mascots, confetti, sounds.** They reward volume and speed, but AMC practice rewards careful work on few problems. They also make a timed mock exam feel like a game.
- **Bright saturated CTAs with white text** (2.1:1) and **uppercase bold buttons.** They fail WCAG and read as childish.
- **Big praise copy** ("Amazing!"). A neutral "Correct." is enough. After a miss, say what happened and what you can do next, not how to feel.
- **Interstitials over the problem** (Khan's sign-up and donation panels pushed the problem off the first screen). Nothing may cover the stem, figure or choices.
- **Low-contrast "elegant" grey text** (Brilliant's α .4 lead at 2.85:1).
- **Animations on grading.** At most a 120 ms colour fade (the current `--fade`). Respect `prefers-reduced-motion`.
- **Hiding the timer behind drama.** Show exam time as plain tabular figures. No pulsing red at 5 minutes. A one-time text notice is enough.

---

## 4. Recommendations for the trainer

### 4.1 Fonts: keep IBM Plex Sans, IBM Plex Mono and Source Serif 4

**Decision: keep all three. Do not switch the UI face to Inter.**

- The consensus is "one neutral grotesque for UI, tight at display sizes". Plex Sans is one. Inter would make the trainer look like every SaaS page in this set (Linear and Notion use Inter; Vercel's Geist and Stripe's Söhne are close relatives). The trainer's identity comes from the Source Serif statements, the way Brilliant's comes from its serif headlines. A distinct but quiet sans next to it is an advantage.
- Plex Sans and Plex Mono share metrics and design, which keeps timers, answer fields and tables consistent with the UI.
- Plex has tabular figures (`font-variant-numeric: tabular-nums`), needed for timers, scores and the bank's year/number columns.
- The bake-off (`docs/design/bakeoff/index.md`) already validated Source Serif 4 at 19/30 and 18/28 with KaTeX at 1.1 em. Brilliant's 1.21 em KaTeX default looked large in this session too, which supports that verdict.
- All three are OFL and already self-hosted from `@fontsource` (latin subset).

**How to use them:**

| Face | Weights | Use |
|---|---|---|
| IBM Plex Sans | 400, 500, 600 only (drop 700 if loaded) | All UI, headings, buttons, tables |
| Source Serif 4 | 400, 400 italic, 600 | Problem statements, choice text, solutions |
| IBM Plex Mono | 400, 500 | Timer, AIME answer field, problem IDs, tabular scores |

Headings use 600 up to 24 px and 500 from 30 px up (the Linear/Brilliant/Stripe pattern of lighter display). Turn on `tabular-nums` for timers, scores, counts and table columns. If you ever do switch, the only good reason would be file weight: Inter variable (one file, all weights) against three Plex static files. Measure that before deciding. It is not a design reason.

### 4.2 Colour tokens

**The main problem in the current palette:** `--accent` #2D46B9 and `--correct` #0B6BA8 are both blue. Under deuteranopia they stay blue (simulated #3761A7 for correct) and look alike. Changing the hue of the correct colour does not fix this: blue/orange is the most colour-blind-safe pair available (deuteranopia simulation keeps blue vs yellow-brown; teal-green vs vermillion collapses to grey vs olive, and green vs red to 1.02:1 lightness contrast). So **keep blue for correct and orange for wrong, and take blue off everything that is not a link or focus**: selection and primary buttons become ink, as on Brilliant, Linear and Vercel.

Light (`:root`):

| Token | Hex | Contrast | Role |
|---|---|---|---|
| `--paper` | #FBFAF7 | | Page background (keep the warm paper) |
| `--surface` | #FFFFFF | | Answer panel, cards, figure plate, menus |
| `--paper-2` | #F3F1EC | | Hover fill, wells, table header |
| `--ink` | #1B1D22 | 16.15:1 on paper | Headings, statement, primary button fill |
| `--ink-2` | #4A4F59 | 7.88:1 | Body UI text |
| `--ink-3` | #626875 | 5.36:1 on paper, 4.95:1 on paper-2 | Meta, captions, placeholders |
| `--line` | #E3E0D8 | 1.26:1 (decorative) | Hairlines, card borders, row dividers |
| `--line-strong` | #C9C5BB | 1.65:1 (decorative) | Table header rule, sticky bar top edge |
| `--rule` | #8A8F99 | 3.11:1 on paper, 3.25:1 on white | Borders of controls (inputs, choice badges, checkboxes); meets 1.4.11 |
| `--accent` | #2D46B9 | 7.48:1 on paper; white on it 7.81:1 | Links, focus ring, current nav item. Not selection, not primary buttons |
| `--accent-wash` | #ECEFFB | accent text 6.81:1 | Current nav background, active filter chip |
| `--on-ink` | #FFFFFF | 16.86:1 on ink | Text on primary button and selected badge |
| `--correct` | #0B6BA8 | 5.46:1 on paper, 5.18:1 on its wash | Correct mark, ✓, "Correct" text |
| `--correct-wash` | #EEF5FA | | Correct row background |
| `--wrong` | #B3530A | 4.84:1 on paper, 4.65:1 on its wash | ✕, "Your answer" text |
| `--wrong-wash` | #FDF4EE | | Wrong row background |

Dark (`@media (prefers-color-scheme: dark)`), keeping the near-black consensus:

| Token | Hex | Contrast |
|---|---|---|
| `--paper` | #15161A | |
| `--surface` | #1D1F24 | |
| `--paper-2` | #24262C | |
| `--ink` | #ECEAE4 | 15.03:1; also the primary button fill (text #15161A, 15.03:1) |
| `--ink-2` | #B9BCC4 | 9.52:1 |
| `--ink-3` | #9499A3 | 6.32:1 on paper, 5.77:1 on surface |
| `--line` | #2E3138 | 1.39:1 (decorative) |
| `--line-strong` | #3B3E46 | 1.69:1 (decorative) |
| `--rule` | #6E737D | 3.80:1 on paper, 3.46:1 on surface |
| `--accent` | #8FA2F5 | 7.45:1 on paper, 6.79:1 on surface |
| `--accent-wash` | #232A4A | |
| `--correct` | #56B4E9 | 7.15:1 on surface, 6.98:1 on its wash |
| `--correct-wash` | #152230 | |
| `--wrong` | #F0A35E | 7.93:1 on surface, 7.74:1 on its wash |
| `--wrong-wash` | #2A1F16 | |

Keep `--plate` light (#FBFAF7) in dark mode as now, so diagrams drawn for white paper stay legible, and give it a 1 px `--line` border.

Rules: accent stays under 5% of visible text. Correct and wrong are never shown by colour alone. Each always has an icon (✓ / ✕) and a word.

### 4.3 Type scale (Plex Sans unless noted)

Replace `--fs-13 … --fs-37` with named roles. Sizes in px.

| Token | Desktop (≥ 1024) | Phone (< 640) | Weight | Tracking | Use |
|---|---|---|---|---|---|
| `--t-display` | 44/48 | 32/36 | 500 | −0.02 em | Landing hero only |
| `--t-h1` | 30/36 | 26/32 | 500 | −0.015 em | Page titles (Problem bank, Results, exam title) |
| `--t-h2` | 24/32 | 21/28 | 600 | −0.01 em | Section titles, problem heading ("2021 AMC 10B · Problem 14") |
| `--t-h3` | 19/26 | 18/24 | 600 | −0.005 em | Card titles, panel headings |
| `--t-body` | 16/24 | 16/24 | 400 | 0 | UI body copy |
| `--t-ui` | 15/22 | 15/22 | 400/500 | 0 | Buttons, nav, table rows, filters |
| `--t-small` | 13/18 | 13/18 | 400 | 0 | Meta, captions, breadcrumbs |
| `--t-label` | 12/16 | 12/16 | 600 | +0.06 em, uppercase | Eyebrows, group labels in settings and filters |
| `--t-statement` (Source Serif 4) | 19/30 | 18/28 | 400 | 0 | Problem statement and choice text (unchanged) |
| `--t-reading` (Source Serif 4) | 18/29 | 17/27 | 400 | 0 | Solutions, about pages (1.6 leading, as Stripe docs and Brilliant wiki) |
| `--t-num` (Plex Mono) | 15/22 tabular | 15/22 | 500 | 0 | Timer, IDs, counts |
| `--t-score` (Plex Mono) | 40/44 tabular | 32/36 | 500 | −0.01 em | Results headline score |

KaTeX stays at 1.1 em of the statement size. Display math in choices stays at statement size.

### 4.4 Spacing, radius, elevation

- **Spacing:** keep `--sp-1 … --sp-9` (4, 8, 12, 16, 24, 32, 48, 64, 96). It matches the consensus. Component interiors use 8–16; between blocks 32–48; landing sections 96 desktop and 64 phone.
- **Heading rhythm:** space above a heading is 2.5–3 times the space below it (`h2`: 48 above, 16 below; `h3`: 32 above, 12 below). Paragraph spacing 0.75 em.
- **Gutters:** keep 16 / 24 / 32 px. Page container for wide pages (landing, bank) `max-width: 1200px`. The problem page keeps the layout spec grid (38rem + 24rem + 48 px gap ≈ 1040 px).
- **Radius:** `--radius-sm: 4px` (inputs, small chips, letter badges, kbd), `--radius: 8px` (buttons, choice rows, figure tiles, menus), `--radius-lg: 12px` (cards, answer panel, dialogs), `--radius-pill: 999px` (filter chips only). This replaces the current 2 px input radius, which is below every exemplar.
- **Elevation:** resting surfaces get a 1 px `--line` border and no shadow. Two shadows only:
  - `--shadow-sticky: 0 -1px 0 var(--line-strong)` for the phone action bar (top edge), and `0 1px 0 var(--line)` for the top bar.
  - `--shadow-pop: 0 1px 2px rgba(16,17,26,.06), 0 8px 24px rgba(16,17,26,.10)` for menus, dialogs, the Enlarge view. In dark mode: `0 8px 24px rgba(0,0,0,.5)` plus the 1 px `--line` border.
- **Focus:** `outline: 2px solid var(--accent); outline-offset: 2px` on everything; on choice rows use a ring (`box-shadow: 0 0 0 2px var(--surface), 0 0 0 4px var(--accent)`), as Khan does, so that the row does not shift.

### 4.5 Component specs

**Button**
- Heights: 40 px desktop, 44 px phone (`--target`). Padding 0 16 px (0 20 px for the main CTA). `--t-ui` at weight 500. Radius 8 px. Icon 16 px, gap 8 px.
- Primary: `--ink` fill, `--on-ink` text. Hover: ink at 88% (light) / 92% (dark). Disabled: `--paper-2` fill, `--ink-3` text, no border.
- Secondary: `--surface` fill, 1 px `--rule` border, `--ink` text. Hover `--paper-2`.
- Quiet: no fill, `--accent` text, underline on hover. Used for *Skip*, *Show answer*, *Hint*.
- At most one primary per view.

**Answer choice (A–E)**
- Full-width row inside the answer panel. Min height 52 px phone / 48 px desktop (`--row-h`). Padding 12 px 16 px. Radius 8 px. 1 px `--line` border, `--surface` fill. Gap between rows 8 px. The whole row is the label/target.
- Letter badge: 28 × 28 px, radius 4 px, 1.5 px `--rule` border, Plex Sans 13 px w600, `--ink-2`. Gap 12 px to the choice text. Choice text in `--t-statement`.
- Hover: `--paper-2` fill. Focus: ring as above.
- **Selected:** badge filled `--ink`, letter `--on-ink`; row border 1.5 px `--ink`. No blue.
- **Correct (after grading):** badge filled `--correct` with a ✓ replacing the letter's place on the right side of the row (keep the letter visible), row fill `--correct-wash`, row border `--correct`, a 13 px label "Correct answer" in `--correct`.
- **Wrong (your pick):** badge outline `--wrong` 1.5 px, ✕ at the right, row fill `--wrong-wash`, label "Your answer" in `--wrong`.
- **Other rows after resolution:** unchanged, text stays `--ink` (no fading below 4.5:1).
- Transition: background and border only, 120 ms, none under reduced motion.

**AIME answer field**
- Plex Mono 24/32 tabular, 500. Width `7ch` + padding, height 48 px, radius 8 px, 1 px `--rule` border, focus ring. Helper text "000–999" in `--t-small` `--ink-3` below.

**Feedback line**
- One line in the answer panel (and in the phone action bar), `--t-ui` w500: icon 16 px + word + detail. "✓ Correct." / "✕ Not (B). One try left." / "Answer: (C) 14". The colour is on the icon and the first word, the rest is `--ink`. Announced through the existing live region.

**Sticky action bar (phone)**
- Keep the layout spec: 56 px + safe area, `--surface` fill, `--shadow-sticky`. Left: status text (`--t-ui`). Right: the one primary button, 44 px tall. Same slot in every state.

**Chips (bank filters, tags)**
- 32 px tall (44 px target via padding or `::after`), padding 0 12 px, radius 999 px, `--t-small` w500. Off: `--surface` with 1 px `--line-strong`; on: `--accent-wash` fill, `--accent` text, 1 px `--accent` border, ✓ 12 px before the label.

**Table / list row (bank, results, history)**
- Row height `--row-h` (52 / 44). 1 px `--line` dividers, no zebra stripes, no cell borders. Header `--t-label` in `--ink-3` with a 1 px `--line-strong` rule below. Numbers right-aligned, tabular. Hover `--paper-2`. The whole row is a link where it opens a problem.

**Card**
- `--surface`, 1 px `--line`, radius 12 px, padding 20 px (16 on phones), no shadow. Title `--t-h3`, body `--t-body` `--ink-2`.

**Callout (note, hint, "figure not to scale")**
- Stripe docs pattern: 2 px left rule in `--line-strong` (or `--accent` for tips), padding-left 16 px, title `--t-label`, body `--t-small` or `--t-body`. No box, no fill.

**Progress**
- Text first ("12 of 25 answered"), then an optional 4 px bar, radius 2 px, track `--line`, fill `--ink`. For exam navigation, 25 small squares (20 px, radius 4 px): empty = 1 px `--rule`, answered = `--ink` fill, flagged = small corner mark. No colours for right or wrong during an exam.

**Timer**
- `--t-num`, in the top bar, `--ink-2`. In the last 5 minutes switch to `--ink` and weight 600 and say so once in the live region. No red, no pulsing.

### 4.6 Page templates

**Landing (`/`)**
- Container 1200 px. Hero left-aligned, not centred: `--t-display` headline (max 16 words, max-width 20ch), a 18/28 `--ink-2` subline (max 34em), one primary button ("Start practising") and one secondary ("Take a mock AMC 10"). 96 px top padding desktop, 48 px phone.
- To the right of the hero on desktop (below it on phones): a real problem card rendered with the real statement component, figure and five choices. This plays the role of Linear's product screenshot and Brilliant's problem cards, but shows the actual product, not an illustration.
- Then three short columns (Practice, Mock exams, Track progress) as cards, 24 px gap, `--t-h3` + two lines. Section spacing 96 / 64 px. Footer with sources and licence links in `--t-small`.

**Problem page (`/p/<slug>`)**
- Keep the layout spec grid. Above the statement: breadcrumb (`--t-small`, `--ink-3`), `--t-h2` heading ("2021 AMC 10B · Problem 14"), a meta line (difficulty swatch + number, topic) in `--t-small`. 24 px from heading to statement.
- Statement at `--t-statement`, `--measure` 64ch. Figure on `--plate`, radius 8 px, 1 px `--line`, capped by `--fig-cap`, caption and *Enlarge* in `--t-small` beneath.
- Answer panel: a card (`--surface`, radius 12, padding 20) holding choices, feedback line, actions. Sticky aside on desktop, flow plus action bar on phones (unchanged).
- Solution after reveal: `--t-reading` in the main column, with a `--t-label` "Solution" eyebrow and 48 px above.

**Exam answer sheet (`/exams/<contest>/<exam>`)**
- Header bar 48–56 px: exam title (`--t-ui` w600), answered count, timer right. 1 px bottom `--line`.
- Sheet column `--col-sheet` 720 px. One row per question: number in Plex Mono 15 tabular `--ink-3` (width 3ch), then five 36 px circular bubbles (44 px targets) A–E, Plex Sans 13 w600. Selected bubble = `--ink` fill, `--on-ink` letter. A flag toggle (quiet button) at the row end. Rows 48 px, hairline dividers, a 12 px extra gap every 5 rows (like the paper sheet).
- Submit is a single primary button at the end and in the header, with a confirm dialog that states unanswered and flagged counts.

**Problem bank (`/problems`)**
- Desktop: Stripe-docs layout. A 280 px filter rail (`--rail`) on the left with `--t-label` group headings and chips/checkboxes, sticky under the top bar; a results list on the right, max 880 px. Phone: a "Filters (3)" secondary button that opens a full-height sheet; active filters show as removable chips above the list.
- Result count above the list in `--t-small` ("214 problems"). Rows as in 4.5: ID (mono), title/first line of the statement (ellipsis), difficulty swatch, status icon (✓ solved, ✕ missed, blank). No thumbnails.

**Results (`/results` / after an exam)**
- Top: a card with the score in `--t-score`, "out of 150" in `--t-small`, and two or three facts in a row (correct / wrong / blank counts, time used). No trophies.
- Then the pacing chart (`--col-chart`) and a per-question table: number, your answer, correct answer, mark (✓ in `--correct`, ✕ in `--wrong`, — in `--ink-3`), time. Primary action "Review missed problems". Secondary "Retake".

**Settings (`/settings`)**
- One column, max 640 px. Groups separated by 48 px, each with a `--t-label` heading. Rows 52 / 44 px: label and help text on the left (`--t-ui` + `--t-small` `--ink-3`), control on the right (switch, select, button). Destructive actions (clear data) at the bottom in their own group, as secondary buttons with `--wrong` text and a confirm step.

### 4.7 Quick checklist when reviewing a redesigned page

1. At most one primary (ink) button visible. Accent only on links, focus and active filters.
2. No pure black, no grey text under 4.5:1, control borders ≥ 3:1.
3. Correct and wrong always carry an icon and a word, and selection is ink, not blue.
4. Headings: 500–600 weight, negative tracking only from 19 px up.
5. Surfaces separated by hairlines; any shadow is on something that floats.
6. Radii only from 4 / 8 / 12 / pill.
7. Nothing covers the stem, figure or choices, and nothing celebrates.
