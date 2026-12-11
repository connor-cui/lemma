# Visual critic: quant puzzle reel, colour and spacing (2026-12-11)

Reel: `dice-multiple-of-6`, 1080x1920. Frames judged: `social/.tmp/quant-dice-multiple-of-6-qTHDx8/check-0..7.png`.
Renderer: `social/scripts/quant-reel.mjs` (`pageHtml()`). Lens: colour scheme and cramping/spacing only.
Reference format: `social/formats/quant-puzzle-reel.md` (QuantProf).

I measured positions in Playwright from the generated `page.html`. Then I rendered a mock with every fix below applied, by
injecting CSS and positions into that page (no source edits):
- `reports/2026-12-11_visual-critic_quant-reel/mock-intro.png` (intro at 2.6 s)
- `reports/2026-12-11_visual-critic_quant-reel/mock-row4-lit.png` (row 4 lit)
- `reports/2026-12-11_visual-critic_quant-reel/mock-question.png` (full question)

## Verdict

Colour: 6/10. Spacing: 5/10. The palette follows QuantProf (black, lime italic header, red keyword boxes) and mostly
hangs together. It feels "off" for two reasons. First, there are three saturated accents in one frame (lime, coral red,
sky blue), and lime does two unrelated jobs. Second, the off-whites don't match: grey `#e6e6e6` cards, warm ivory dice and
`#f4f4f4` text. Spacing is what makes it look home-made:
- the most important numbers (the fractions) are the smallest glyphs on screen;
- red boxes on consecutive caption lines touch with 0 px between them;
- every word has 12 px of extra padding, so captions read as "What  is  the";
- the footer sits exactly on the Instagram caption line, so it gets covered;
- the intro's caption runs into the bottom overlay zone;
- the row-4 label ends at x = 957, inside the right-hand button column.

All of these are cheap fixes, and the mock shows they fit.

## Measured layout today (main scene, t = 21 s)

| Element | Box (x0, y0, x1, y1) | Problem |
|---|---|---|
| Header title | 0, 215, 1080, 295 | The glyph top is about 232 px, right at the 220 px IG top bar |
| Subtitle | 0, 301, 1080, 344 | Only 6 px below the title, but about 95 px above the grid |
| Dice faces | x 76..464, y 440..1006 | Visual gap is 38 px across but 50 px down, so the grid is uneven |
| Row labels | x 588..787 (rows 1-3), 588..957 (row 4) | Row 4 runs 27 px into the right 150 px zone |
| Fraction digits | about 25 px tall, next to a 50 px "P(6)" | The answer data is the smallest text |
| Caption | 90, 1130, 990, 1304 | 144 px below the grid, then 196 px of empty space to the footer |
| Keyword boxes | for example 528..767 / 783..852 / 868..954 | "multiple of six" shows as 3 separate chips |
| Footer | 0, 1500, 1080, 1540 | Starts exactly at the IG bottom 420 px line, so it is covered |
| Intro: "quant" box / "interview" box | y 1450..1537 / 1537..1624 | 0 px vertical gap, the boxes touch |
| Intro caption | 1450..1624 | Its second line is inside the bottom 420 px zone |
| Intro tagline / disclaimer / caption | 1290 / 1368 / 1450 | Two bold white blocks say the same thing, 47 px apart |

## Problems, worst first

### QR-01 Major: keyword boxes touch and fragment; word spacing too loose
In the intro, the "quant" box ends at y = 1537 and the "interview" box starts at y = 1537 (check-3). Each box is the full
87 px line box (58 px × 1.5) because `.w` is inline-block with `padding:0 6px`. That same padding sits on *every* word,
so each word gap is the space (about 16 px) plus 12 px, which is 0.48 em. In check-6, "multiple of six" shows as three
chips with 16 px gaps between them. QuantProf boxes one phrase as one tight block that hugs the cap height.

Fix (CSS in `pageHtml()`):
```css
.cap{line-height:1.5}
.w{display:inline-block;padding:0}                 /* no padding on plain words */
.w.k,.kb{padding:3px 10px;margin:0 -4px;line-height:1.15;border-radius:10px;background:#e5484d}
```
The box is now 58 × 1.15 + 6 = about 73 px inside an 87 px line, which leaves about 14 px between stacked boxes (the mock
measured "quant" ending at 1240 and "interview" starting at 1254). Also merge runs of consecutive keywords into one box.
In `captions()`, wrap a run in `<span class="w kb" data-at="<first word's time>">`, put the inner word spans (class
`w`, not `k`) inside it, and separate them with spaces. Then "multiple of six" and "three quarters" each become one bar.
If a run isn't really a phrase, for example "six half", drop "half" from `keys`.

### QR-02 Major: fractions are the smallest thing on screen; row 4 is in the IG button column
`\tfrac12` at 50 px gives digits about 25 px tall, half the height of "P(6)". On a phone that is roughly 8 pt, and those
digits are the puzzle's data. Row 4 (`P(2) = P(5) = ½`) ends at x = 957.

Fix:
- Labels: `\dfrac12`, `\dfrac34`, `\dfrac16`, `P(2) = P(5) = \dfrac12`.
- `.m{font-size:46px}`. Digits come out about 31 px tall, a full-size stacked fraction like the Manim reference.
- Geometry: `DIE = 116, GAP = 26, ROW = DIE + GAP (= 142), LEFT = 64, TOP = 440`, with
  `labelX = LEFT + 3*DIE + 2*GAP + 18` (= 482).
- `.arrow{width:56px}`, `.arrow i{width:42px}`, `.lab{gap:18px}`.

In the mock, row 4 ends at x = 902, which is 28 px clear of the 930 px line. The fraction stack is about 110 px tall, so
it fits the 142 px row pitch.

### QR-03 Major: footer hidden by the IG caption; intro caption in the bottom zone
The footer starts at y = 1500, exactly where the IG caption and username overlay begins (the bottom 420 px). The intro
caption runs from 1450 to 1624.

Fix:
- `.foot{top:1345px}`.
- `.cap{top:1075px}`. A two-line caption then ends at 1249, about 70 px below the grid and about 96 px above the footer.
- `.cap0{top:1160px}`. It now ends at 1334.

Nothing important sits below y = 1390.

### QR-04 Major: too many accents; lime has two meanings
In the main scene, lime (header, active-row outline), red (keywords) and blue `#58c4dd` (arrows) all compete. Lime and
the coral red are near-complements at full chroma, and blue adds a third hue that carries no meaning. QuantProf's newer
reels (the ones this copies) use lime + red + white only. Their older reel used blue arrows, but no red and no lime
header.

Fix: drop blue and make arrows neutral, then let the *active* row's arrow turn lime, so lime always means "the thing
being talked about":
```css
.arrow i{background:#bdbdbd} .arrow b{border-left-color:#bdbdbd}
.lab.on .arrow i{background:#b8f03a} .lab.on .arrow b{border-left-color:#b8f03a}
```
To make `.on` work:
- give each `.lab` the same `data-hi` / `data-lo` as its row's cells;
- in `window.frame`, run `for (const l of $('.lab')) l.classList.toggle('on', t>=+l.dataset.hi && t<+l.dataset.lo)`.

The final palette is black, white/grey neutrals, ivory dice (a material, not an accent), lime for brand and focus, and
red for spoken keywords. Keep `#e5484d` (white bold text on it is 4.7:1). If it reads too pink next to the lime, use
`#e03a3e` (about 4.6:1). Don't go more orange.

### QR-05 Minor: header spacing (cramped internally, loose externally)
The subtitle sits 6 px under the title, but the grid is about 95 px below the subtitle. The title glyphs touch the 220 px
top zone.

Fix: `.head{top:240px}` and `.head .s{margin-top:14px;color:#bdbdbd}`. The subtitle then ends at 377 and the dice start
at about 449, a 72 px gap. The space under the title is now 14 px, so the title and subtitle still read as one unit.

### QR-06 Minor: uneven grid gutters; the lit row nearly collides
The visual gaps are 38 px across and 50 px down. When a row is lit it scales by 1.06 and gains a 6 px lime stroke, which
squeezes the across gap to about 12 px between outlines (check-5).

Fix: use `ROW = DIE + GAP` so both gaps are equal (about 45 px with the values in QR-02), and set the lit scale to
`1.03` instead of `1.06` in `frame()`. The glow alone marks the row.

### QR-07 Minor: logo cards are glaring, unequal and wasteful
- Three 700×190 slabs of `#e6e6e6` are the largest bright area of the whole reel. The grey reads as dirty next to the
  white text.
- `box-shadow` does nothing on pure black.
- The logos are optically unequal: SIG is about 525 px wide, Jane Street about 300 px and HRT about 210 px.

Fix:
- `.card{left:230px;width:620px;height:160px;border-radius:28px;background:#f4f4f4;box-shadow:none}`.
- Logo heights: Jane Street 104, HRT 100, SIG 68.
- In `introAt`: `y1 = 560 - up*190`, `y2 = 560`, `y3 = 750`. That gives a 30 px gap and cards spanning 370..910.

### QR-08 Minor: the intro tagline competes with the caption
"The kind of puzzle quant firms ask" (50 px, 700, white) and "Can you solve this quant interview puzzle" (58 px, 700,
white) are two bold white blocks 47 px apart that say the same thing. The owner asked for the tagline, so keep it, but
demote it so the caption leads.

Fix: `.tag.a{top:985px;font-size:46px;font-weight:600;color:#e8e8e8}` and `.tag.b{top:1060px;font-size:26px;color:#8b8b8b}`.
With `.cap0{top:1160px}` the order is cards 370..910, tagline 985, disclaimer 1060, caption 1160..1334, with about 70 px
between groups.

### QR-09 Polish: the content is off-centre (by design)
The content spans x 70..902, so the left margin is 70 and the right is 178. That is right for the IG button column. Keep
it, but don't "fix" it by centring.

### QR-10 Polish: end card (being replaced)
For the new one, keep the logo and both lines between y 560 and 1300. Use lime only on the mark and the handle. Use
white 56 px for "Leave your answers in the comments below" and grey `#9a9a9a` for anything secondary.

## Proposed system

| Token | Value |
|---|---|
| Background | `#000000` |
| Primary text | `#ffffff` (captions), `#e8e8e8` (tagline), `#bdbdbd` (subtitle, arrows), `#8b8b8b`/`#9a9a9a` (disclaimer, footer) |
| Brand + focus | `#b8f03a` lime: header, active-row outline, active arrow, end-card mark |
| Keyword | `#e5484d` box, white text, 10 px radius, 3/10 px padding, merged per phrase |
| Material | ivory dice gradient (unchanged); logo cards `#f4f4f4` |
| Safe area | content in x 60..930, y 240..1390 |
| Vertical rhythm | header 240..377 · grid 440..990 · caption 1075..1249 · footer 1345..1385 |
| Grid | DIE 116, GAP 26, ROW 142, LEFT 64, TOP 440, labelX 482, label 46 px `\dfrac` |
| Captions | 58 px / 700, line-height 1.5, no padding on plain words |

## Keep
- Pure black, the lime italic 800 header and red keyword boxes. They make the format recognisable.
- The ivory dice: the gradient, pips and slight random rotation look real and tactile.
- Left-aligned grid with labels to the right, so content stays out of the IG button column.
- KaTeX serif labels against the sans captions. That serif/sans split is the Manim signature.
- Word-by-word reveal timed to the voice; the lime outline on the active row.
