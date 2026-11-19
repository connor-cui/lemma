# Round A website QA (UX round, 2026-11-18)

Reviewer: website-qa agent. I did not write this code. Scope: the layout implementation (`docs/reviews/ux/fixes-layout.md`)
checked against `docs/design/layout-spec.md` and the earlier findings in `docs/reviews/ux/website.md` (WEB-nn).

**Setup.** Build: `apps/web/dist` as rebuilt by the implementer; no `src` file is newer than `dist/client/sw.js`, so I did not rebuild.

**Servers.**
- `wrangler dev` on 127.0.0.1:4630 (`TRAINER_RL_OFF:1`, `--persist-to .wrangler/state-4630`).
- `wrangler dev --ip 0.0.0.0` on 4631 (`state-4631`), used for the LAN/HTTP check over `http://192.168.134.109:4631`.
- Then, on 4631, a local throttling reverse proxy in front of 4630. It adds 150 ms RTT and shares one 1.6 Mbit/s downlink, which is Lighthouse's mobile profile. CPU was slowed 4× through CDP in Chromium.

The session restarted once, and I restarted both servers. All my servers are stopped. I did not touch 4321 or 4322 and did not contact the tunnel. Another agent's server on 4620 was left alone.

**Tools.** Playwright 1.65.1 with its Chromium headless shell and WebKit. I didn't try Firefox.

**Scripts and raw output:** `C:\Users\cslha\AppData\Local\Temp\claude\ed1510a21ea731c3\36d64c92-e8c5-4b43-81a4-32b8eb1b801a\scratchpad\webqa\ra\`
- `matrix.mjs` → `matrix.json`
- `interact.mjs` → `interact.json`
- `perf.mjs` → `perf.json`
- `axe.mjs` → `axe.json`
- `sw.mjs`, `upd.mjs`, `lan.mjs`, `throttle.mjs`, `cls.mjs`, `kb2.mjs`
- screenshots in `shots/`

## 1. Summary

**Better than before:**
- **No page scrolls sideways in its default state.** That holds for 14 routes × 20 profiles (Chromium and WebKit), from 320 px to 1920 px, at 200 % zoom, and on landscape phones.
- **Panes follow the spec.** `/p` and the exam page switch to two panes at ≥ 1024 × 480. They stay one pane on every phone in landscape and at 1100 × 450.
- **The sticky action bar works.** It is on screen on every phone and tablet profile. It sits beside the panel on desktop.
- **Rotating mid-attempt loses nothing.** A selected choice, timed-exam answers and the running timer all survive rotating a phone (Pixel 7, iPhone 15, iPhone SE), and also rotating an iPad Mini across the 1024 px breakpoint. The answers survive a reload.
- **axe found 0 violations.** That covers 92 runs (WCAG 2.2 AA): every route plus 6 interactive states, at Pixel 7 and 1366 px, light and dark, plus a WebKit iPhone pass.
- **Prior findings fixed:** WEB-04, WEB-06, WEB-07 and WEB-09. WEB-08 is met as the spec words it.
- **New metadata works.** robots.txt, the absent sitemap, `og:*` tags, the favicon and per-page descriptions behave as briefed.
- **The service worker is fine.** The precache is 34 assets, 292 KB raw / 94 KB gzip, about 400 KB on disk. Throttled, it is fully installed and in control 3.7 s after the first navigation. Updates swap in within about 0.3 s.
- **Load times are good.** Throttled cold-load LCP is 0.63–1.36 s on every page.

**New problems:**
- **WA-01 (Major): forced colours.** A selected answer looks the same as an unselected one, on the exam sheet and on `/p`. In Windows High Contrast a student can't see their own answers.
- **WA-02 (Major): `/problems` layout shift.** CLS is 0.37 on desktop, even unthrottled, and 0.62 on a throttled phone. The whole list and footer jump when the island replaces the SSR shell.
- **WA-03 (Major, existed before this round): the curve table overflows.** Opening "Curve as a table" on `/` or `/about/difficulty` makes the page scroll 110 px sideways at 320 px. It overflows on every phone (the table is 422 px wide).
- The rest are Minor or Polish:
  - the bank row cuts off the problem number of the equivalent ("about AMC 10 #");
  - landscape phones lose about a third of the height to sticky chrome;
  - the bank keeps two panes at heights under 480 px;
  - Settings repeats the https sentence over HTTP, in a garbled form;
  - an update drops the old release's precache straight away;
  - a few touch targets are still small;
  - no `og:image`.

## 2. Device × page matrix

**Profiles:**
- WebKit: iPhone SE, iPhone 15, iPad Mini, iPad Pro 11, each in portrait and landscape, plus 1366 × 768, 1920 × 1080 and 200 % zoom.
- Chromium: Pixel 7 (portrait and landscape), Galaxy S24, Galaxy S9+, 320 × 640 touch, 1100 × 450 touch (a short, wide device), 1366 × 768, 1920 × 1080 and 200 % zoom (683 × 384 @2x).

**What "pass" means:**
- the expected status code;
- no horizontal scroll;
- nothing past the viewport outside a scroll container;
- no unintended clipped text (KaTeX MathML and visually hidden text excluded);
- the action bar is on screen where it should be.

**Panes:**
- `/p` is 2 panes on iPad landscape, iPad Pro landscape, 1366 and 1920; 1 pane everywhere else, including 1100 × 450 and 200 % zoom.
- The exam page is one column at 1100 × 450.
- `/problems` is 2 panes at 1100 × 450 (WA-06).

| Page | Phones portrait (SE, 15, Pixel 7, S24, S9+, 320) | Phones landscape (SE, 15, Pixel 7) | iPad Mini P/L, iPad Pro P/L | 1100 × 450 touch | 1366 / 1920 (both engines) | 200 % zoom (both) |
|---|---|---|---|---|---|---|
| `/` | pass; WA-03 (table opened), WA-09 | pass, WA-05 | pass, WA-09 | pass | pass | pass |
| `/exams` | pass | pass | pass | pass | pass | pass |
| `/exams/amc10/2023a` | pass; WA-01 (forced colours) | pass, WA-05 | pass | pass (1 column) | pass, WA-01 | pass |
| `/exams/aime/2024i` | pass | pass, WA-05 | pass | pass | pass | pass |
| `/problems` | WA-04 (row clipping); WA-02 under throttle | pass | pass | WA-06 | WA-02 | pass |
| `/p/o-0001`, `o-0002`, `o-0004` | pass; WA-01 (forced colours) | pass, WA-05 | pass | pass, WA-05 | pass | pass, WA-05 |
| `/p/o-0005` | pass | pass, WA-05 | pass | pass | pass | pass |
| `/settings` | pass; WA-07 over HTTP; WA-10 | pass | pass | pass | pass | pass |
| `/about/difficulty` | pass; WA-03 (table opened), WA-09 | pass | pass | pass | pass | pass |
| `/about/sources` | pass | pass | pass | pass | pass | pass |
| `/offline` | pass | pass | pass | pass | pass | pass |
| 404 | pass (status 404) | pass | pass | pass | pass | pass |

### Earlier WEB findings

| ID | Status now | Evidence |
|---|---|---|
| WEB-04 | **Fixed**; new wording problem WA-07 | Over `http://192.168.134.109:4631` (Chromium Pixel 7 and WebKit iPhone 15) the headline reads "Not protected: Open the site over https:// to let the browser keep your data." It no longer says "not supported by this browser". |
| WEB-06 | **Fixed** | At every touch profile, the breadcrumbs, Enlarge, *Show answer without trying*, *Choose an answer* and `summary` toggles are all ≥ 44 px tall. Short one-word breadcrumbs are 44 px tall but narrow ("AIME" 32 × 44, "Exams" 39 × 44). |
| WEB-07 | **Fixed** | Footer links are ≥ 44 px tall. `/offline` "Home" is 40 × 44. |
| WEB-08 | **Met as the spec words it** | The histogram bar buttons are 26 × 44, so the full height is the target. The width stays 26 px (WA-09). |
| WEB-09 | **Fixed** | `/p` integer field: `inputmode=numeric`, `enterkeyhint=go`, no `maxlength`. Enter submits (`/api/grade` was requested in Chromium and WebKit). The AIME sheet keeps `next`. |
| WEB-10 | **Fixed for the placeholder site** | Details in §5. |

## 3. Findings

| ID | Area | Device / browser | Severity | Repro | Expected vs actual | Cause (file:line) | Fix |
|---|---|---|---|---|---|---|---|
| WA-01 | A11y: forced colours | Windows High Contrast / any `forced-colors: active` (Chromium; Edge on Windows is the real case) | **Major** | Emulate forced colours. On `/exams/amc10/2023a`, *Practice untimed*, choose B on row 1. Or on `/p/o-0001`, choose B. Shots: `shots/forced_Pixel7_exams_amc10_2023a.png`, `forced_Pixel7_p_o_0001.png` | **Expected:** the chosen bubble or choice is visibly different. **Actual:** every tile and choice looks the same, and the header says "1/25 done" with no visible mark. The native radios are `opacity: 0`, and the selection is shown only with `background`/`border-color`, which forced colours replace. On `/p`, only the bar's "(B) selected" text tells you. Also, every top-nav link shows the 2 px underline, because the transparent border becomes visible, so the current page can't be told apart. | `styles/components.css:428-437` (`.choice:has(input:checked)`), `:631-635` (`.tile input:checked + span`), `:653` (blank tile), `styles/base.css:198-205` (`.topnav a` transparent border). There is no `@media (forced-colors: active)` rule anywhere. | Add `@media (forced-colors: active)`: <br>• checked tile and choice letter: `background: Highlight; color: HighlightText; forced-color-adjust: none`, or a thick `outline: 3px solid Highlight`; <br>• the blank tile: a `CanvasText` border; <br>• `.topnav a { border-bottom-color: Canvas }`, with `[aria-current] { border-bottom-color: Highlight }`. <br>Add a forced-colours case to `a11y.spec`/`layout.spec`. |
| WA-02 | Performance: CLS | Desktop (all engines with the layout-shift API); phones under throttling | **Major** | Cold load `/problems`: 1366 × 768 at local speed, or Pixel 7 at 150 ms / 1.6 Mbit/s / 4× CPU | **Expected:** CLS ≤ 0.1. **Actual:** 0.366 at 1366 (fast and throttled) and 0.619 on Pixel 7 throttled. The shifted nodes are `UL.problem-rows`, `P.label muted`, the histogram `ramp` spans and `FOOTER`. The SSR HTML has 9 placeholder rows and "Loading problems…". The island then renders 45 rows and the histogram, pushing everything below. `/settings` has a smaller version: 0.17 on throttled Pixel 7 and 0.04 at 1366, when StorageStatus replaces "Checking storage…" and its buttons appear. | `islands/BankFilter.tsx` (client render of rows and histogram after the index fetch); the `pages/problems/index.astro` shell. `islands/StorageStatus.tsx:77-83` (one-line placeholder, then a block about 4 lines tall). | SSR the default, unfiltered list from the build-time index, so the island hydrates in place. Or give the list and histogram a reserved `min-height` that matches the rendered size. For StorageStatus, render a same-height skeleton including the button row. Add a CLS assertion to `perf.spec`. |
| WA-03 | Reflow (WCAG 1.4.10) | Every phone (the table is 422 px; it overflows below about 454 px); both engines | **Major** (existed before this round; WEB-nn missed it because the details was closed) | `/` or `/about/difficulty` at 320–412 px, open "Curve as a table" | **Expected:** the table scrolls inside its own box, or reflows. **Actual:** the whole page scrolls 110 px sideways at 320 px (Chromium and WebKit). The table column "About" wraps word by word and the sticky top bar is pushed off its column (`shots/curve_table_c320.png`). | `styles/components.css:221` (`.curve-table table` has no scroll wrapper); `components/DifficultyCurve.astro:230` | Wrap the table in a `<div class="table-scroll" tabindex="0" role="region" aria-label="Curve as a table">` with `overflow-x: auto`. Or, below 640 px, drop the per-contest columns into a stacked layout. Extend `layout.spec`'s no-horizontal-scroll check so it runs with every `<details>` open. |
| WA-04 | Layout: bank rows | Phones < about 420 px (Pixel 7 412, Galaxy S9+, iPhone SE, 320) | Minor | `/problems` at 412 px or 320 px (`shots/Pixel_7_problems.png`, `iPhone_SE_problems.png`) | **Expected (spec §4):** line 2 keeps "badge · D · equivalent" whole and truncates the topics. **Actual:** the equivalent is cut with no ellipsis ("about AMC 10 ·" at 412 px, "about AMC 10 #" at 320 px), while the topics show in full. The problem number, the useful part, is lost. | `styles/components.css:926` (`grid-template-columns: minmax(0, max-content) minmax(0, 1fr) auto`) together with `.pr-diff { overflow: hidden }` at `:949-958` | Give the difficulty column `auto` (or `max-content`) and let topics take `minmax(0, 1fr)` with their ellipsis. Or shorten the equivalent below 420 px ("≈ 10 #1"). Add a check that `.pr-diff` has no overflow. |
| WA-05 | Sticky chrome on short screens | Phones in landscape (iPhone SE 667 × 320, iPhone 15 734 × 343, Pixel 7 915 × 360), 200 % zoom, 1100 × 450 | Minor | `/p/*` and an exam sheet in landscape | **Expected:** most of the screen is content. **Actual:** on `/p` the 48 px top bar plus the 56 px action bar take 104 of 320 px (33 %), leaving 216 px for the problem. On the exam sheet the top bar plus the 48 px sheet header take 96 of 320 px (30 %). At 1100 × 450 it is 112 of 450 px. | `styles/base.css` (`.topbar` is sticky at all sizes); `components.css:1596-1617` (bar); the sheet header | At `(max-height: 479px)`, make `.topbar` `position: static` (the sheet header and action bar already carry the controls), or hide it on scroll down. |
| WA-06 | Spec deviation: panes | Short, wide touch screens (foldables and small tablets in landscape, at heights under 480 px) | Polish | `/problems` at 1100 × 450 | **Expected (spec §1):** one pane whenever height < 480 px. **Actual:** the 280 px rail plus the list (rail 362 px tall, scrolling inside itself); `/p` and the exam page do switch to one pane. | `styles/components.css:767` and `:1020`, `:1092`, `:1159`, `:1304` (`@media (min-width: 1024px)` with no `min-height: 480px`) | Use `(min-width: 1024px) and (min-height: 480px)` for the bank too, as `/p` and the exam page do. |
| WA-07 | Copy: Settings over HTTP (WEB-04 follow-up) | Any browser over plain HTTP (LAN) | Minor | `http://<LAN-IP>:<port>/settings` → *Ask the browser to keep my data* (`shots/lan_settings_chromium.png`) | **Expected:** one clear sentence, and no action that can't work. **Actual:** the same sentence appears three times (headline, persistence line, status line). The persistence line reads "Persistent storage: Open the site over https:// to let the browser keep your data. (asked when you asked, 11/18/2026)." The button stays enabled although it can never work over HTTP, and the usage line reads "using unknown of unknown". | `islands/StorageStatus.tsx:85` (`unsupported()` puts INSECURE inside the "Persistent storage: … (asked …)" template at `:103`), `:117-121`, `:107-108` | When `!isSecureContext`, show the headline only. Hide or disable the persist button (keep *Download a backup*, which still works). Replace the usage line with "Storage size isn't available over http://". |
| WA-08 | Service worker update | All (Chromium measured; WebKit installs the same way) | Minor | Install the SW (40 entries in `trainer-sw-<release>`), keep a tab open on an exam, deploy a new release (simulated by changing the release id in `/sw.js` through the proxy), call `reg.update()` | **Expected (TEC-01 rationale):** an old tab's lazy chunks are still there offline. **Actual:** the new worker installs, `skipWaiting()` + `clients.claim()` take over the open tab in about 0.3 s, and `activate` deletes the old cache. After a real deploy, the old tab's `local.<oldhash>.js` is gone from both the cache and the server, so precaching doesn't help that tab. The saver queue and the TEC-02 notice are what save the student. No UI tells the user a new version is active. | `lib/sw-source.ts` (install → `skipWaiting`, activate deletes every non-current cache) | Acceptable with the TEC-02 queue. If old tabs should keep working offline, keep the previous release's cache until no client uses it (`clients.matchAll()` on activate), or drop `skipWaiting` and show "New version: reload" instead. |
| WA-09 | Touch targets (remaining) | All touch profiles | Polish | Measured at every touch profile | **Expected:** at least 44 × 44, or the 24 px WCAG 2.5.8 minimum plus spacing (axe passes). **Actual:** <br>• the top-bar wordmark "Trainer" is 49 × 24 on every page; <br>• difficulty-curve bar links on `/` and `/about/difficulty` are 27–33 × 43–48; <br>• the curve table "Open" links are 36 × 24 (`a.table-link`); <br>• bank histogram bars are 26 × 44 (WEB-08 met as the spec words it, but adjacent 26 px bars are easy to mis-tap); <br>• the one-word breadcrumbs "AIME" and "Exams" are 32/39 × 44. | `styles/base.css` `.wordmark`; `components/DifficultyCurve.astro:254` (`.table-link`); `BankFilter.tsx` histogram | Add `.wordmark` and `.table-link` to the coarse-pointer `min-height: var(--target)` list (`components.css:1733`). Add `min-width: var(--target)` with centred text for breadcrumb links. |
| WA-10 | Copy/metadata | Link previews, crawlers | Polish | View source on any page; `/nope-404` | **Expected:** previews show an image, and the 404 page has its own description. **Actual:** `og:title`/`og:description`/`og:type` are on every page, but there is no `og:image` or `twitter:card`, so previews have no image. The 404 page uses the generic site description. `robots.txt` allows everything while the site only lives on Quick Tunnel or LAN addresses, so a random tunnel host could be indexed. | `layouts/Base.astro:51-57`; `pages/404.astro`; `pages/robots.txt.ts` | Add `og:image` (the 512 px icon or a 1200 × 630 card) once `site` is real, since it needs an absolute URL. Give the 404 page "Page not found". Consider `Disallow: /` while `publicSite()` is null. |

### Checked and not a problem

- **`interactive-widget=resizes-content`:**
  - It is present on every page: `width=device-width, initial-scale=1, interactive-widget=resizes-content`.
  - WebKit (all iOS profiles) logs one console error per page: `Viewport argument key "interactive-widget" not recognized and ignored.` Layout is the same as without it, and the bar stays `position: sticky`.
  - Harmless, but it shows up in Safari Web Inspector. iOS Safari itself also ignores the key.
- **Keyboard, simulated by shrinking the viewport:**
  - Pixel 7, layout viewport cut by 42 % (what Chrome does with `resizes-content`): the bar re-pins to the new bottom (431–487 of 487).
  - Chromium headless doesn't auto-scroll the focused field the way real Chrome does, so straight after the resize the field (444–488) was under the bar.
  - After a `scrollIntoView({block:'nearest'})`, which is what Chrome does for the focused editable, `scroll-padding-bottom: 72px` puts it at 371–415, clear of the bar. The hint line just touches the bar's top.
  - On iOS the layout viewport doesn't shrink, so the bar will sit behind the keyboard. Enter (labelled "Go") submits. This needs a real device (§6).
- **Keyboard-only navigation (1366, `/p/o-0001`):** the tab order is skip link → nav → breadcrumb → attribution → Enlarge → description → choices → *Choose an answer* → Submit → Hint → *Show answer…* → curve table. Every stop has a 2 px solid outline and was on screen.
- **Reduced motion:** no transitions or animations are computed on `/p` in either mode, `scroll-behavior` is `auto`, and there is no smooth scrolling in the source. Nothing to reduce.
- **Forced colours, layout only:** no overflow on `/`, `/p/o-0001`, `/p/o-0005`, the exam sheet or `/problems`. Diagrams keep their plate background. There is a cosmetic notch where the display-style fraction (o-0001 choice B) meets the choice border. The only real problem is WA-01.
- **A WebKit "Refused to apply a stylesheet" CSP message** came only from Playwright's screenshot caret-hiding style. Without screenshots there were no CSP messages in either engine. The inline `astro-island` style hash matches.
- **INP proxies** (Pixel 7, 4× CPU), from Event Timing:
  - choice click + Submit on `/p`: up to 48 ms;
  - *Practice untimed* click: 96 ms;
  - sheet radios: 16 ms;
  - opening the filter sheet: 64 ms; filter checkbox: 32 ms.
  - All are under 200 ms.

## 4. Performance (throttled)

**Method.** The throttle proxy (150 ms RTT, 1.6 Mbit/s down shared across connections) with 4× CPU in Chromium on the Pixel 7 profile. Every load is cold, in a fresh context, with the SW blocked. Bytes are transfer sizes as served by `wrangler dev`, which gzips. Production Cloudflare uses brotli plus HTTP/2/3, so real numbers should be a little better.

| Page | TTFB | FCP | LCP (element) | CLS | HTML | CSS | JS | Fonts |
|---|---|---|---|---|---|---|---|---|
| `/` | 230 | 680 | 680 (lede) | 0 | 7.6 KB | 7.1 KB | **53.1 KB / 15 files** | 46 KB / 2 |
| `/exams` | 194 | 660 | 660 | 0 | 4.4 | 7.1 | 11.7 | 46 / 2 |
| `/exams/amc10/2023a` | 194 | 652 | 708 | 0 | 5.9 | 7.1 | 26.4 | 46 / 2 |
| `/exams/aime/2024i` | 201 | 700 | 772 | 0 | 5.6 | 7.1 | 26.4 | 46 / 2 |
| `/problems` | 196 | 576 | 672 | **0.619** | 5.9 | 7.1 | 18.9 (+2.1 KB index JSON) | 46 / 2 |
| `/p/o-0001` | 225 | 892 | 892 (figure) | 0.0002 | 7.9 | 11.3 | 19.1 | 108 KB / 5 (KaTeX Main + Math, Plex, Source Serif) |
| `/p/o-0002` | 213 | 828 | 828 | 0.0004 | 6.9 | 11.3 | 18.1 | 108 / 5 |
| `/p/o-0005` | 215 | 788 | 1356 (choice figure) | 0 | 7.3 | 11.3 | 19.1 | 66 / 3 |
| `/settings` | 200 | 548 | 660 | **0.172** | 4.5 | 7.1 | **55.6** | 61 / 3 |
| `/about/difficulty` | 204 | 692 | 692 | 0 | 5.6 | 7.1 | 0.4 | 46 / 2 |
| `/about/sources` | 181 | 632 | 632 | 0 | 2.3 | 7.1 | 0.4 | 46 / 2 |

**WebKit** (iPhone 15, network throttle only):

| Page | LCP / FCP |
|---|---|
| `/` | 620 |
| `/p/o-0001` | 1324 |
| `/exams/amc10/2023a` | 1518 |
| `/problems` | 1616 |

WebKit's first paint on the exam page and `/problems` is about 0.9 s later than Chromium's. The headless Windows WebKit build is not a good stand-in for Safari, so treat it as a pointer only. WebKit doesn't expose layout-shift, so it has no CLS figure.

**Fonts.**
- `font-display: swap` gives a FOUT, not a FOIT.
- The swaps produce no measurable CLS: the largest is 0.0004, on `/p/o-0002`, from KaTeX glyphs.
- 108 KB of fonts on `/p` is the biggest cost. The KaTeX woff2 are only fetched where math appears.

**JS weight.**
- `/p` (17.5 KB) and `/exams` (24.2 KB) are within the 35 KB budget the implementer reports.
- The landing page and Settings load the IndexedDB chunk `local.*.js` (33 KB gz) eagerly. Total JS there is 53–56 KB, all after first paint, so it doesn't affect LCP.
- Note only: if a budget is wanted for `/`, defer StorageStatus/ExamStatus until idle.

**Service worker precache** (`dist/client/sw.js`):
- `ASSETS` holds 34 files: every `/_astro/*.js`/`*.css` and the 5 `idx/v316c3d0055/*.json`. That is 292 KB raw, 94 KB gzip.
- The biggest are `local` (114 KB / 33 KB gz), `Base.css` (30 / 7), `AnswerSheet` (30 / 10), the KaTeX CSS `_slug_.css` (25 / 4) and `BankFilter` (17 / 6).
- Plus 6 shell entries.
- Fonts, diagrams and `/p`/exam HTML are not precached. They are cached on first use.

**Install, throttled** (Chromium, Pixel 7, 4× CPU, cold):
- `load` at 1.6 s;
- `serviceWorker.ready` and all 40 entries cached at 3.7 s;
- 43 requests, 160 KB transferred in total;
- `storage.estimate()`: 477 KB used, of which 402 KB is caches.

WebKit (iPhone 15 profile, loopback): ready 2.0 s after `load`, 40 entries.

**Offline after install:**

| Page | Result |
|---|---|
| `/` | served from cache |
| `/exams` | served from cache |
| `/problems` | served from cache; all 45 rows render from the precached index (TEC-04 confirmed) |
| `/p/o-0001` (visited) | served from cache, fonts loaded |
| `/p/o-0003` (never visited) | "You're offline" page |
| `/exams/amc10/2023a` (never visited) | "You're offline" page, as designed |

**Update:** see WA-08.

**Caching headers:** these are unchanged from WEB-nn and are sound.
- `/_astro`, `/idx`, `/d`: immutable, 1 year.
- HTML: 300 s plus SWR.
- `sw.js`: no-cache.
- `favicon.ico`, `robots.txt` and the manifest fall under the 300 s default. That's fine.

## 5. Metadata

**Titles and descriptions:**
- Titles are unique per route ("2023 AMC 10A · Trainer", etc.).
- Descriptions are now page-specific for `/exams`, the exam pages, `/problems`, `/p/*`, `/settings` and `/about/*`.
- `/` and the 404 page use the site default (WA-10).
- `lang="en"` everywhere.

**Social tags:**
- `og:title`, `og:description` and `og:type=website` are on every page.
- There is no `og:url` or canonical while `site` is `trainer.invalid`, as the spec intends, and no `og:image` (WA-10).

**Robots:**
- `/offline` has `robots=noindex`. The 404 page returns status 404.
- `robots.txt` returns 200 `text/plain` with exactly `User-agent: *` / `Allow: /`, and no `Sitemap:` line.

**Sitemap:** `/sitemap.xml` returns 404 (the HTML 404 page), and the build emits no file. That's correct while the site is the placeholder. I didn't build with a real `site`, so the non-placeholder path is unchecked. `src/pages/[sitemap].xml.ts` reads `import.meta.env.SITE` in `getStaticPaths` and `site` in `GET`; check that both see the same value on the first real-domain build.

**Icons:**
- `/favicon.ico` is a valid ICO: 1 image, 32 × 32, PNG-encoded, 135 bytes, served as `image/vnd.microsoft.icon`.
- It is linked as `sizes="32x32"`, with icon-192 as a PNG icon and the apple-touch-icon.
- The manifest is unchanged and valid: `id`, `start_url=/?app=1`, `scope=/`, standalone, 192/512/maskable icons.
- `theme-color` meta is set for light (#FBFAF7) and dark (#15161A).

## 6. What needs a real device

| Check | Device | Steps |
|---|---|---|
| Keyboard plus action bar, Android | Pixel or Galaxy, Chrome, over HTTPS | Open `/p/o-0002`, tap the field. The page should shrink (`resizes-content`): the field and the bar should both be visible above the keyboard, the field above the bar, and the key labelled "Go". Type 12, press Go: the result line appears in the bar. Repeat on an AMC sheet row near the bottom (`/exams/aime/2024i`, row 13): the row should sit below the 48 px sheet header, with the key labelled "Next". |
| Keyboard, iOS | iPhone, Safari | Same steps. Expected: the page doesn't resize, and the bar stays at the bottom of the layout viewport, behind the keyboard. Check that Safari scrolls the field into view, that "Go" submits, and that after the keyboard closes the bar is back at the bottom edge and not floating mid-screen. |
| Landscape phone | iPhone SE or 15, Android | Rotate to landscape during an attempt on `/p/o-0001` and during a timed exam. The choice and answers should be kept and the timer keep running (both verified in emulation). Judge whether 216 px of content height is workable (WA-05). |
| Safe areas | iPhone with a notch or Dynamic Island, landscape, both installed and in Safari | `viewport-fit=cover` is not set, so `env(safe-area-inset-*)` should be 0 and iOS should letterbox. Confirm the sticky bar isn't under the home indicator and the top bar isn't under the notch. |
| Forced colours | Windows 11, Edge, Settings → Accessibility → Contrast themes → "Desert" or "Night sky" | On an exam sheet, choose B on row 1: the chosen bubble should be visible. Today it isn't (WA-01). Check the top nav's current page too. |
| Install and update | Android Chrome, over the HTTPS link | Install, answer a question, then restart the server with a new build while the app is open. The app should keep working, and answers given just before should still be saved after reopening (WA-08 / TEC-02). |
| Text spacing | Any browser with a WCAG 1.4.12 bookmarklet (the CSP blocks injected styles in automation) | Apply it on `/p/o-0001`, an exam sheet and `/problems` at 375 px. Look for clipping, especially in the 72 px fixed bank rows (WA-04 makes this likely). |
| LAN reachability | Phone on the same Wi-Fi | As in WEB-11: the firewall still blocks `workerd.exe` inbound on Public networks, so I tested LAN mode only from this machine through its LAN IP. |
