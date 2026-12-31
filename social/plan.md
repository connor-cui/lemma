
> Rescheduled 2026-11-27: every post moved one day earlier (launch Sun Nov 29 7:45 p.m. ET, reels Tue Dec 1 and Sat Dec 5, carousel Thu Dec 3). Weekday names below may predate this.

# Lemma Instagram: launch week (2026-11-30 to 2026-12-06), v3 (every other day)

The account does not exist yet. Everything here is a draft. Nothing is published until the owner
approves it and the separate publish script runs.

v1 (a "meet Lemma" product post, a static problem image and a 4-slide solution) was rejected on
2026-11-25 and deleted. v2 follows
`reports/2026-11-25_competitor-researcher_top-math-accounts.md` and
`reports/2026-11-25_competitor-researcher_reels-craft.md`:
- every post contains a real contest problem, and the site appears only in the call to action.
  **One exception, requested by the owner on 2026-11-25:** the Nov 29 launch announcement Reel
  (real screen recordings of the site, cut as a product-launch edit). The research warns that
  product reels flop (Brilliant's "Dark Mode is LIVE": 328 likes on 484K followers), so it opens
  on a student pain point instead of the product, flashes real typeset AMC/AIME problems, and
  runs 24.5 s. Judge it on sends and profile visits rather than likes;
- mostly faceless challenge Reels ("solve it in 10 seconds"), with contest prestige in the title
  (3Blue1Brown's IMO reel, Tibees' exam framing), plus 7-10 slide solution carousels;
- **answers live in the pinned comment (owner rule, 2026-11-25):** challenge posts ask viewers to
  comment A-E and never show the answer in the reel, the problem image or the caption. Each post
  folder has `pinned_comment.txt` (answer letter + value, 2-4 line plain-text solution, "Did you get
  it? More like this: link in bio"), posted from the account and pinned right after publishing.
  Walkthrough carousels may still show the answer on a later slide, and also get a pinned comment;
- cadence (owner, 2026-12-06): post once every day, 7 a week, one per day (was every other day), at
  each day's best time (ET): Sun 8 p.m., Mon 4 p.m., Tue 7:30 p.m., Wed 4 p.m., Thu 7:30 p.m.,
  Fri 4 p.m., Sat 10 a.m. Media is rendered automatically inside each Instagram PR from the `render`
  spec in its post.json (`instagram-render-pr.yml` runs `social/scripts/render-due.mjs`);
- research first (owner rule, 2026-12-06): each week's plan starts with research on competitors'
  most successful reels, and the posts mimic their formats and hooks (never their content).

| # | Date (ET) | Format | Problem id | Key (pinned comment only) | Hook (first line of caption / on-screen title) | Status |
|---|-----------|--------|------------|-----|-----------------------------------------------|--------|
| 1 | Mon 11-30 16:00 | Launch Reel, 24.5 s, real screen recordings + motion graphics | none (montage of real AMC/AIME problems) | n/a, no pinned comment | "Free AMC 10, AMC 12 and AIME practice: real past problems, graded and timed." On screen: "Still prepping for the AMC with PDFs and a phone timer?" | drafted |
| 2 | Wed 12-02 16:00 | Reel, 16 s, solve in 10 s, no reveal | `amc10-2024a-1` | A (2) | "Can you solve 2024 AMC 10A Problem 1 in 10 seconds? No calculator." | drafted (+ pinned comment) |
| 3 | Fri 12-04 19:30 | Carousel, 9 slides | `amc10-2023b-8` | A (7) | "Units digit of 2022^2023 + 2023^2022: the 2023 AMC 10B trick in 9 slides." | drafted (+ pinned comment) |
| 4 | Sun 12-06 20:00 | Reel, 16 s, solve in 10 s, no reveal | `amc10-2024a-5` | D (23) | "2024 AMC 10A Problem 5: the smallest n with n! divisible by 2024. 10 seconds." | drafted (+ pinned comment) |

## Week 2 (2026-12-07 to 2026-12-13), planned 2026-11-28, NOT RENDERED

The cloud session could not reach lemma.math-prep.workers.dev (proxy 403, host not on the environment
allowlist), so no media were rendered and the problem statements and answers could not be checked
against the site. Copy is drafted in `social/drafts/` (not the queue, so nothing can publish). To finish:
allow the host, run `node social/scripts/reel.mjs 2026-12-07-reel-amc10-2024b-1 2026-12-11-reel-amc10-2022b-7`
and `node social/scripts/render.mjs 2026-12-09-carousel-amc10-2024b-7` (the scripts verify answers), view the
frames, then move each folder to `social/queue/` and set `"status": "draft"`.
Rhythm continues from the Sat Dec 5 reel (Dec 7, 9, 11; the next post would be Sun Dec 13).

| # | Date (ET) | Format | Problem id | Key (pinned comment only) |
|---|-----------|--------|------------|-----|
| 5 | Mon 12-07 16:00 | Reel, 16 s | `amc10-2024b-1` | B (2022) |
| 6 | Wed 12-09 19:30 | Carousel, 7 slides | `amc10-2024b-7` | A (0) |
| 7 | Fri 12-11 16:00 | Reel, 16 s | `amc10-2022b-7` | B (8) |

Problem 2022b-7 moved from the earlier "problem-of-the-day image" idea to a reel. Answer letters B, A, B;
the Dec 9 carousel repeats A from earlier weeks, swap in another problem if it should vary.

Earlier "Next up" list (superseded by the table above for 2024b-7, 2024b-1, 2022b-7): carousel `amc10-2024b-7` (A, 0), reel
`amc10-2024b-1` (B, 2022), problem-of-the-day image + Story poll `amc10-2022b-7` (B, 8) followed by its
solution carousel two days later.

Launch week mix: 1 launch Reel, 2 challenge Reels, 1 carousel. All problems are diagram-free so the
current renderers handle them; next week should add one figure problem ("name the figure" titles,
Andy Math's pattern) once the renderers draw `content/diagrams/` SVGs.

Links between posts: the Dec 3 carousel's last slide asks for the units digit of \(7^{2024}\) (answer 1,
since 2024 sits in position 4 of the cycle 7, 9, 3, 1), which sets up the next powers-of-7 carousel. A
problem-of-the-day answer goes in its pinned comment and is walked through in the next post.
Every post (planned ones included) gets `pinned_comment.txt` and `"pinned_comment": "pinned_comment.txt"`
in `post.json`; captions say "Comment your answer (A-E) ... the answer is in the pinned comment" and
never state the answer.

## Formats

**Reel ("solve it in 10 seconds", `social/scripts/reel.mjs`).** 1080x1920, 30 fps, H.264 High +
AAC 48 kHz stereo, 16 s (inside the 14-18 s target).
- 0 s: contest pill ("2024 AMC 10A #1"), title line, problem and choices A-E already on screen.
- 1-11 s: 10-second countdown number and draining bar, "Pause and solve"; last 3 seconds turn orange.
- 11 s: "Comment A-E" / "Answer in the pinned comment", held to the end. 12.5 s: "Send this to
  your AMC partner / link in bio". No solution steps, no highlighted choice, no answer ding (the
  script fails if answer markup appears in the page).
- 15.3-16 s fades back to the opening frame so the reel loops.
- Safe zones: everything critical sits between y = 250 and about 1370 (the script fails if the
  stage runs past 1480), side margins 80 px; a small site/credit line sits at y = 1470. The cover
  (`cover.jpg`) is the opening frame, with the title inside the central 1080x1440 grid crop.
- Audio: tick-tock and cue tones from ffmpeg (no reveal ding) over an original lo-fi music bed
  from `social/scripts/music.mjs` (120 BPM, so the ticks land on the beat; the melody changes per
  post). No library songs, so the publisher posts reels with their music on its own (owner,
  2026-12-11).

**Carousel (`social/scripts/render.mjs`).** 1080x1350 (4:5) sRGB JPEGs, 7-10 slides.
Slide 1: hook + problem + choices + "Comment A-E, then swipe" (never the answer). Slide 2: "Step 1" written as a
second hook. One step per slide, numbered n/N. Answer slide, then "the trap", then
"Send this to your AMC partner" + a teaser for the next post. Music must be added in the app.

**Captions** (playbook template): keyword-rich first line with the contest and problem number;
"<year contest>, Problem n · topic"; "Comment your answer (A-E) ... the answer is in the pinned comment ... Send it to your AMC partner" (never the answer itself); "link in bio
(lemma.math-prep.workers.dev)"; the credit line "Problem © Mathematical Association of America
(AMC)."; 3 hashtags (#AMC10 #AMC12 #mathcompetition; the cap is 5). No invented statistics.

## Problem notes (answers from `content/keys/`, re-derived by hand)

- `amc10-2024a-1`: \(9901\cdot101 = 990100 + 9901 = 1{,}000{,}001\); \(99\cdot10101 = 1010100 - 10101 = 999{,}999\); difference **2 (A)**.
- `amc10-2023b-8`: units digits of \(2^{2023}\) (cycle 2, 4, 8, 6; 2023 = 4*505 + 3, so 8) and \(3^{2022}\) (cycle 3, 9, 7, 1; 2022 = 4*505 + 2, so 9); 8 + 9 = 17, so **7 (A)**.
- `amc10-2024a-5`: \(2024 = 2^3\cdot 11\cdot 23\); \(n!\) contains the prime 23 only when \(n\ge 23\), and 23! contains 8 and 11, so **23 (D)**.
- `amc10-2024b-7`: \(7^{2024}(1 + 7 + 49) = 57\cdot 7^{2024} = 19\cdot 3\cdot 7^{2024}\), so remainder **0 (A)**.
- `amc10-2024b-1`: 1012 people to the left, 1009 to the right, plus the person: **2022 (B)**.
- `amc10-2022b-7`: distinct integer roots \(r\ne s\) with \(rs = 36\): pairs (1,36), (2,18), (3,12), (4,9) and their negatives (6,6 is excluded); each gives a different \(k = -(r+s)\), so **8 (B)**.

## Rendering

From the repo root: `node social/scripts/reel.mjs [post-dir ...]` (about 90 s per reel) and
`node social/scripts/render.mjs [post-dir ...]`. Shared code is in `social/scripts/lib.mjs`
(problem bank loader, KaTeX 0.19.1, site fonts, browser path). Scratch files go to
`social/.tmp/` on D:, never the C: temp folder. Both scripts stop if the answer key no longer
matches what a hand-written solution assumes. `reel.mjs` probes each MP4 with ffprobe.

## Decisions for the owner

1. **Reveal: decided 2026-11-25.** Reels end on "Comment A-E / Answer in the pinned comment"; the
   answer and a short solution go in a pinned comment from the account. Someone must post and pin
   that comment right after each publish (by hand, or the publish script if it gains that step).
2. **Audio: decided 2026-12-11.** Music is built into every reel (original, made by
   `music.mjs`), so nothing is added by hand. The launch reel now has its own upbeat track in place
   of the Steve Lacy song.
3. **Carousels need music added in the app** (the API cannot), and the publish script must
   support 9-image carousels and Reels with a custom cover.
4. **Account setup from the research:** Creator account rather than Business (wider music
   library); check Teen Account rules if the holder is under 18. Trial Reels need about 200+
   followers, so Friday's reel is a normal reel for now.
5. **Times** are the playbook's ET slots; confirm the time zone. Friday has no carousel slot in the
   playbook (its Friday slot is a 4 p.m. Reel), so the Dec 3 carousel uses the weekday carousel time, 7:30 p.m.
6. **Launch Reel (Nov 29):** `social/queue/2026-11-30-announce-lemma/`. It shows the 25-question
   diagnostic's start page. On 2026-11-25 the live diagnostic could not start for a new visitor (the
   bank index's `diagnostic.json` was an empty list, so the page says "You've seen almost every
   problem"). Fix that before Nov 29, or set this post to `"status": "hold"`.

# Week of 2026-12-14 to 2026-12-20 (one post a day)

Research: `reports/2026-12-12_instagram-manager_reel-research.md`. All media is rendered from each
`post.json` "render" spec by the "Instagram render (PR)" workflow after the PR opens. Answer letters
were checked against public answer keys (search results), not the live site, which the cloud
environment cannot reach; a wrong letter fails the render. Problems not used before (checked against
`social/queue`, `social/published` and the open Instagram PR).

| Date (ET) | Format | Problem id | Key (pinned comment only) | Copies |
|---|---|---|---|---|
| Mon 12-14 16:00 | Challenge reel, 10 s | `amc10-2024b-3` | E (21) | 10-second challenge + tempting wrong answer (20) |
| Tue 12-15 19:30 | Carousel, 6 slides | `amc10-2023b-3` | D (25/169) | Slide-2-as-hook carousel with trap slide |
| Wed 12-16 16:00 | Challenge reel, 10 s | `amc10-2024a-3` | B (7) | 10-second challenge + tempting wrong answer (10) |
| Thu 12-17 19:30 | Challenge reel, 10 s | `amc10-2023b-4` | C (1,625) | 10-second challenge + tempting wrong answer (162.5) |
| Fri 12-18 16:00 | Carousel, 7 slides | `amc10-2022b-4` | A (15 s after 4:58) | Slide-2-as-hook carousel with trap slide |
| Sat 12-19 10:00 | Challenge reel, 10 s | `amc10-2023a-5` | E (18) | 10-second challenge + tempting wrong answer (15) |
| Sun 12-20 20:00 | Challenge reel, 10 s | `amc10-2023a-3` | A (8) | 10-second challenge + tempting wrong answer (9) |

Every caption starts with the contest and problem number, and ends with "Send this to the friend who'd
say <wrong answer>". The Dec 7-13 plan-only PR (#10) and its drafts are separate from this week.
