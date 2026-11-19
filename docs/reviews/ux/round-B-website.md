# Round B website QA (UX round, 2026-11-18)

Reviewer: website-qa agent (round B). I did not write this code, and I am not the round-A reviewer. Scope: the re-checks you asked for (WA-01..03, WEB-06..09), what round A missed, and how ready the site is for a real public deploy.

**Build.** `apps/web/dist`, as rebuilt by the visual reviewer at 17:05 (release `2026-11-18-ef9bef17`, sw.js precaches 35 assets). I waited for that rebuild and did not rebuild myself.

**Servers** (all stopped at the end; I did not touch 4321, 4322 or another agent's 4710):
- `wrangler dev` on 127.0.0.1:4730 (`state-4730`, `TRAINER_RL_OFF:1`).
- On 4731:
  - a throttling proxy (150 ms RTT, one shared 1.6 Mbit/s downlink) in front of 4730;
  - then, for the service-worker test, real `wrangler dev` servers that my script started and stopped in turn, one per release (r1 → r2 → r3) (`state-4731`).
- The LAN check (binding `0.0.0.0`) was refused by the permission system, so I did not do it (§4).

**Tools:**
- Playwright 1.65.1: Chromium headless shell and WebKit.
- **Firefox did not launch** (`browserType.launch: spawn UNKNOWN`, firefox-1572). Nothing below covers Firefox.

**Scripts and raw output:** `C:\Users\cslha\AppData\Local\Temp\claude\ed1510a21ea731c3\36d64c92-e8c5-4b43-81a4-32b8eb1b801a\scratchpad\webqa\rb\`
- `reflow.mjs` → `reflow-*.json`
- `ts.mjs` → `ts*.json`, `ts-rest.log`
- `fc.mjs` / `fc2.mjs` (forced colours)
- `kb.mjs` → `kb-*.json`
- `cls.mjs` → `cls.json`
- `swrel.mjs` → `swrel-*.json`; `mkrel.mjs` builds the releases
- `meta.mjs`, `targets.mjs`, `rm.mjs`, `bankw.mjs`
- screenshots in `shots/`

## 1. Summary

**Round-A fixes hold:**
- **WA-01 (forced colours) is fixed.** In Chromium emulation, light and dark, phone and 1366, every selectable state is visible:
  - the chosen choice and sheet bubble;
  - the chosen blank;
  - the current nav link;
  - the pressed histogram bar;
  - checked filters;
  - graded marks (✓ ✕ – glyphs);
  - focus rings.
- **WA-02 (layout shift) is fixed.** Throttled CLS (150 ms / 1.6 Mbit/s / 4× CPU) is at most 0.031 on all 14 routes (Pixel 7 and 1366). It was 0.62 / 0.17 before.
- **WA-03 (curve table) is fixed.** At 320, 360 and iPhone SE, and at 400 % zoom, with every `<details>` open, no page scrolls sideways. The curve table scrolls in its own region.
- **WEB-06, WEB-07 and WEB-09 stay fixed. WEB-08 is still met only as the spec words it.**

**Reflow and zoom pass:**
- **Reflow (1.4.10):** 28 route states × 7 profiles (320/360/SE, 200 % and 400 % zoom, both engines) give 0 cases of page-level horizontal scroll.
- **Text spacing (1.4.12):** no clipping at 375 (Chromium and WebKit), 768 or 1366, except two cosmetic spills (WB-13).
- **Reduced motion:** no animations or transitions run in either mode.

**New problems from round B:**
- **WB-01 (Major):** the full-screen filter sheet hides the focused checkbox completely under its sticky footer (WCAG 2.4.11), in both engines, on phones and at 400 % zoom.
- **WB-02 (Major, WebKit):** on `/p`, arrow keys move the selection to a choice that sits completely under the action bar, and it shows no focus ring.
- **WB-03 (Major):** over two real releases, the service worker keeps the previous release (WA-08 works) and deletes it one release later, as designed. But visited problem and exam pages, fonts and diagrams only ever live in the cache of the release in which they were first fetched. After a second deploy they are gone offline (verified in WebKit; in Chromium the HTTP cache hides it).
- The rest are Minor or Polish:
  - in WebKit the sheet's default "–" blank is a dead end for Right/Down arrows;
  - the bank side sheet clips the difficulty column at 640–715 px;
  - code-only deploys on the same day reuse the cache name, so old chunks build up;
  - small metadata and target nits.

**Installability:** Chromium reports no installability errors and no manifest errors. The icons are valid and the maskable icon's artwork is inside the safe zone.

**Public deploy:** the checklist is in §5.

## 2. Device × page matrix

**Profiles:**
- Reflow: 320 × 640 touch (Chromium), 360 × 740 touch (Chromium), iPhone SE (WebKit), 200 % zoom (640 × 360) in both engines, 400 % zoom (320 × 256) in both engines.
- Text spacing: 375 (Chromium and WebKit), 768 touch, 1366.
- Keyboard: 390 × 664 in WebKit and Chromium, and 320 × 256 (400 %) in WebKit.

"pass" means:
- no page-level horizontal scroll;
- nothing outside the viewport except inside a scroll container;
- no clipped text;
- the focused element is visible.

| Route / state | 320–390 phones (both engines) | 200 % zoom | 400 % zoom | Text spacing 375 / 768 / 1366 | Keyboard (WebKit phone) |
|---|---|---|---|---|---|
| `/` default, details open | pass | pass | pass (table scrolls in its region) | pass | pass |
| `/exams` | pass | pass | pass | pass | pass |
| `/exams/amc10/2023a`: default, details, practice answered, overflow menu, submit dialog, timed graded + pacing table | pass | pass | pass | pass (the overflow menu is a popover by design) | WB-04 |
| `/exams/aime/2024i` typed (123 / 1000 / -7) | pass | pass | pass | pass | pass |
| `/problems`: default, filtered with chips | pass | pass | pass | pass; WB-13 at 1366 | pass |
| `/problems` filter sheet open | pass | **WB-05** (640 px side sheet clips rows) | pass, but **WB-01** (139 px usable) | pass | **WB-01** |
| `/p/o-0001`: default, details, selected, resolved + solution, Enlarge dialog | pass | pass | pass | pass; WB-13 | **WB-02** |
| `/p/o-0002`: field error, wrong answer then retry | pass | pass | pass (bar 78 px of 256) | pass | pass |
| `/p/o-0005`: default, selected + details | pass | pass | pass | pass | not run |
| `/settings` | pass | pass | pass | pass | not run |
| `/about/difficulty` (open), `/about/sources` | pass | pass | pass | pass | not run |
| `/offline`, 404 | pass | pass | pass | pass | not run; WB-08 (metadata) |

**Re-checks:**

| ID | Status | Evidence |
|---|---|---|
| WA-01 | **Fixed** | `fc.mjs` / `fc2.mjs`, Chromium `forcedColors: 'active'`, light and dark, Pixel 7 and 1366. <br>• Chosen choice: 3 px `Highlight` outline plus a filled letter; unchosen: `CanvasText` border. <br>• Chosen tile: `Highlight` fill; chosen blank: `Highlight` border (`shots/fc_phone-dark_sheet.png`). <br>• Current nav link: `Highlight` underline; others none. <br>• Pressed histogram bar: 2 px `Highlight`. <br>• Checkboxes and radios: native. <br>• Results strip: ✓ / ✕ / – glyphs in `LinkText` (`fc2_results.png`). <br>• Focus rings: outline, forced to `Highlight` (sheet tiles keep the authored accent, visible). <br>• Curve-bar focus: an SVG stroke that stays at the authored colour (visible). <br>Remaining Polish: WB-07. Note: Chromium drops forced-colours emulation in `fullPage` screenshots, so judge only the viewport shots. |
| WA-02 | **Fixed** | `cls.json`. Pixel 7 throttled: `/problems` 0.0003, `/settings` 0.031, `/p/*` ≤ 0.003, the rest 0. 1366 throttled: `/p/o-0001` 0.023 (KaTeX font swap), `/settings` 0.008. LCP 0.68–1.66 s throttled. |
| WA-03 | **Fixed** | `reflow-*.json`: `div.table-scroll` 422/304–328 px is an inner scroller; page `scrollWidth` equals the viewport at 320, 360, SE and 400 %, in both engines. |
| WEB-06 | **Fixed** | At 360 touch, breadcrumbs, Enlarge, summaries and "Show answer…" are all ≥ 44 px. |
| WEB-07 | **Fixed** (footer) | `/offline` "Home" is still 40 × 44 (WB-12). |
| WEB-08 | **Met as the spec words it** | Histogram bars are 31 × 44 at 360 px; curve bars are 31 × 46. |
| WEB-09 | **Fixed** | `/p` field: `inputmode=numeric`, `enterkeyhint=go`, `autocomplete=off`. AIME rows: `next`. |
| WA-07 | **Not verified** | This needs plain HTTP on a LAN address. Binding `0.0.0.0` was refused here (§4). |
| WA-08 | **Works as designed** | See WB-03 for its limit. |

## 3. Findings

| ID | Area | Device / browser | Severity | Repro | Expected vs actual | Cause (file:line) | Fix |
|---|---|---|---|---|---|---|---|
| WB-01 | Focus not obscured (WCAG 2.4.11 AA), filter sheet | Phones (< 640 px) and 400 % zoom; Chromium and WebKit | **Major** | 390 × 664: `/problems` → *Filters* → Tab through the sheet (`kb.mjs`) | **Expected:** each focused control is at least partly visible. **Actual:** focus lands on controls that are completely behind the sticky `.facet-sheet-foot` (*Clear all* / *Show n problems*): <br>• at 390 px: topic checkboxes "alg.linear", "alg.quadratics" (top 608–664 px), and partly the range inputs and "Figure"; <br>• at 400 %: 18 of 40 Tab stops (AIME, Original problems, both range pairs, topics, *More topics*). <br>The sheet doesn't scroll them into the clear area. | `styles/components.css:837-846` (`.facet-rail.is-open { position: fixed; overflow: auto }`) together with the sticky `.facet-sheet-head` / `.facet-sheet-foot` (`:880ff`). `html` has `scroll-padding` (`base.css:14`), but the sheet is its own scroller and has none. | `.facet-rail.is-open { scroll-padding-top: calc(56px + 8px); scroll-padding-bottom: calc(61px + 8px); }` (or token heights). Add a `layout.spec` case: Tab through the open sheet and assert that `elementFromPoint` at the focused control's centre is the control. |
| WB-02 | Keyboard on `/p` (WebKit / Safari) | WebKit, any phone viewport (390 × 664 and 320 × 256) | **Major** (needs a real-device check, §4) | `/p/o-0001`: Tab to choice A, press ↓ (`kb.mjs`, `kbshot.mjs`; `shots/kb_webkit_p_arrow.png`) | **Expected:** B is selected, focused, ringed and visible above the action bar. **Actual:** B is selected ("(B) selected" in the bar) but sits at y = 602–656, completely under the 56 px action bar. `input.matches(':focus-visible')` is **false**, so `.choice:has(input:focus-visible)` draws no ring. WebKit scrolled only to the raw bottom edge, ignoring `scroll-padding-bottom`. Chromium keeps the ring and the choice in the clear (538 px). | `styles/components.css:446-449` (ring only on `:focus-visible`); `components.css:1723-1724` (`scroll-padding-bottom`, which WebKit's radio arrow navigation doesn't apply); `islands/AnswerBox.tsx` (no scroll on change) | In the choice `onChange`/`onFocus`, call `e.currentTarget.closest('.choice').scrollIntoView({ block: 'nearest' })`; that call respects `scroll-padding`. Also show the ring on `.choice:has(input:focus)` while a keyboard flag is set (set it on `keydown`, clear it on `pointerdown`), so WebKit's missing `:focus-visible` doesn't matter. |
| WB-03 | Service worker: offline after two deploys | All engines (verified in WebKit; Chromium masks it, see the note) | **Major** | `swrel.mjs webkit`: <br>• r1: visit `/`, `/p/o-0001`, both exams and `/about/difficulty`; <br>• deploy r2 and `reg.update()`; <br>• deploy r3 and `update()`; <br>• go offline. | **Expected:** pages and files the student has already opened stay available offline until they are superseded. **Actual:** <br>• after r2: r1 is kept (51 entries) beside r2 (41), and everything works offline. WA-08 is correct, and the old tab's lazy `local.*.js` came from the SW (`sw=true`). <br>• after r3: r1 is deleted. `/p/o-0001`, `/exams/amc10/2023a`, `/exams/aime/2024i` and `/about/difficulty` now show "You're offline". Every IBM Plex woff2 fails, so text falls back to the system font. The old tab, reloaded, shows the offline page. <br>**Cause:** a visited page, font or diagram is only put into the cache that is current at first fetch, and is never copied forward. In Chromium, HTML (`max-age=300`) came from the HTTP cache within 5 minutes, which hid this. | `lib/sw-source.ts` `asset()` / `page()` write to `CACHE` (the release cache); `activate()` deletes everything except `CACHE` and `prev` | Keep the per-release precache, but put runtime entries in a release-independent cache: <br>• hashed `/_astro/*.woff2`, `/d/*`, `/icons/*`, which are immutable, so they never need dropping; <br>• visited HTML. <br>Bound it by count or LRU (for example 200 pages) and never delete it on activate. Alternatively, on activate, copy `/d/`, font and page entries from `prev` before deleting it. Extend `round-b.test.ts`: r1 visits a page, then after r1 → r2 → r3 the page and its fonts are still matched. |
| WB-04 | Keyboard on the AMC sheet (WebKit) | WebKit (Safari with a hardware keyboard: iPad, Mac) | Minor | `/exams/amc10/2023a` → *Practice untimed* → Tab into row 2 (`arrow.mjs`, `arrow2.mjs`) | **Expected:** → or ↓ moves to and selects A. **Actual:** unanswered rows have the "–" blank radio (value `""`) checked, and it is last in the group, so Tab lands on it. In WebKit → and ↓ do nothing from the last radio (no wrap), and ← selects E. Chromium wraps ↓ to A. Over 25 rows the WebKit walk answered 0 rows with →. | `islands/AnswerSheet.tsx` (blank is the default-checked, last radio) | Put "–" first in each group (→ then selects A in every engine). Or leave no radio checked by default and offer a separate "clear" action. On-device check in §4. |
| WB-05 | Layout: bank beside the side sheet | 640–715 px wide with the side sheet open: 200 % zoom on 1280–1366 laptops, iPhone SE and small phones in landscape (667 × 375), small tablets | Minor | `/problems` at 640 × 360 → *Filters* (`bankw.mjs`; `shots/bank_sheet_640.png`) | **Expected (VA-13):** ID and difficulty stay readable. **Actual:** the list is 232–292 px wide. The difficulty cell wraps to three lines inside the fixed 56 px row (content 61–72 px), so the badge and "D ≈ 1.0" are cut off at the top, and the equivalent's problem number at the bottom. It is fine from 720 px. | `styles/components.css:852-878` (`(min-width: 640px)` side sheet, `8rem minmax(0,1fr)` grid, fixed row heights) | Start the side sheet at `min-width: 768px` and use the full-screen sheet below. Or, while the sheet is open, let rows grow (`height: auto; min-height: 56px`). |
| WB-06 | SW cache growth on code-only deploys | All | Minor (from reading the code) | Deploy twice on the same day with the same content and different code | **Expected:** each deploy gets a new cache, and the cache from two releases back is deleted. **Actual:** `release_id` is `<build date>-<content hash>` (`tools/import/src/build.ts:465`), so a code-only deploy keeps the same `CACHE` name. sw.js still changes (the ASSETS list), so the new worker installs into the **same** cache, and `activate` deletes nothing (`prev === CACHE`). Old hashed chunks build up until the date or content changes. | `tools/import/src/build.ts:465`; `apps/web/src/pages/sw.js.ts` (`META.release_id`) | Derive the cache name from a hash of the precache list plus `release_id` (for example in `precacheList()` in `astro.config.mjs`, which already sees every asset). Then every deploy that changes any asset gets a new cache. |
| WB-07 | Forced colours: difficulty badge | Windows High Contrast | Polish | `/p/o-0001` or `/problems` with forced colours | **Expected:** filled and empty ramp segments differ. **Actual:** filled segments' `background` is forced to `Canvas`, so all 7 segments look empty. "D ≈ 1.0" is still printed, so no information is lost. | `styles/components.css:4-27` (`.ramp-n` backgrounds), `:66-75` | In `@media (forced-colors: active)`: `.dbadge-seg[class*="ramp-"] { forced-color-adjust: none; background: CanvasText; }`. |
| WB-08 | Metadata: 404 | Crawlers | Polish (for a public deploy: Minor) | `GET /404` (and `/404.html` → 307 → `/404`) | **Expected:** 404. **Actual:** **200** with the 404 page (a soft 404), and the 404 page has no `noindex`. Once `site` is real, Base will also emit `canonical` and `og:url` for `/404` and `/offline`. | `pages/404.astro`; `layouts/Base.astro:39-58` (canonical for every page) | Add `<meta name="robots" content="noindex">` to the 404 page. Skip canonical, `og:url` and the sitemap for `/404` and `/offline` (Base prop `noindex`). |
| WB-09 | On-screen keyboard: bank range inputs | Phones | Polish | `/problems` filter sheet: Problem number and Year fields | **Expected:** whole-number keypad. **Actual:** `type=number` gives `inputmode=decimal` for `f-n-*` and `f-y-*`, and there is no `enterkeyhint`. | `islands/BankFilter.tsx` (range inputs) | `inputmode="numeric"` for problem number and year (keep `decimal` for D); `enterkeyhint="done"`. |
| WB-10 | Offline manifest | WebKit (all, offline) | Polish | Any page offline (`swrel.mjs webkit`) | **Actual:** `manifest.webmanifest` fails on every offline page. It is precached in `SHELL`, but the fetch handler only serves `immutable()` paths and HTML, so the request goes to the network. Harmless console noise. | `lib/sw-source.ts` fetch listener | Serve `/manifest.webmanifest` cache-first too (or add it to `immutable()`). |
| WB-11 | Keyboard landing (WebKit) | WebKit | Polish (platform behaviour) | Tab on `/` | Safari's default Tab skips links. The first Tab stop is the curve "table" `summary`, and the skip link and nav are unreachable unless the user turns on "Press Tab to highlight each item". The site can't change that. Note it in the help text, or don't rely on Tab alone for anything the skip link is the only route to. | none | Keyboard help: "Safari: Option-Tab moves between links". |
| WB-12 | Touch targets (left over) | Touch, 360 px | Polish | `targets.mjs` | `/offline` "Home" is 40 × 44. Inline links: the 404 page's "exam list" / "problem bank" are 19 px tall, and the results "AoPS Wiki" is 59 × 17. These are allowed under the 2.5.8 inline exception. "CC BY-SA 4.0" is 313 × 39. | `pages/offline.astro`; `pages/404.astro`; `ResultsView.tsx` | `min-width: var(--target)` on the offline links; it's fine to leave the inline ones. |
| WB-13 | Text spacing (1.4.12) cosmetics | 1366 (Chromium) | Polish | `ts.mjs c1366` (`ts-rest.log`) | `/problems` `.pr-diff` content is 244 px in a 224 px column: it spills 20 px towards "Where", with no overlap seen. `/p` `.problem-layout` is 4 px wider. KaTeX math followed by punctuation can wrap the comma to the next line (", as shown." in o-0001, `shots/ts_c1366__p_o_0001_default.png`). | `components.css` desktop bank grid (`14rem` difficulty column); `packages/render` (math plus following punctuation not kept together) | Difficulty column `minmax(14rem, max-content)`; wrap math together with the punctuation after it in `white-space: nowrap`. |

**Checked and not a problem:**
- **Reduced motion.** With `reducedMotion: reduce` and with `no-preference`, no `animationstart` or `transitionrun` fires and `document.getAnimations()` is empty, across all 28 states. `scroll-behavior` is `auto`.
- **Dialogs.**
  - Submit sheet: focus starts on *Keep working* and Tab never leaves the dialog.
  - Enlarge (Close focused): Esc returns focus to *Enlarge figure 1*.
  - Filter sheet: Esc closes it and returns focus to *Filters (0)*.
  - All checked in both engines and at 400 %.
- **Focus after actions.** *Practice untimed* focuses the "Answer sheet" heading. Grading focuses "Results". `/p` Submit focuses the result line (TA-04 holds in WebKit).
- **Sticky chrome at 400 % (320 × 256).**
  - The top bar is static (VA-18).
  - The sheet header is 48 px (19 %), and the `/p` action bar is 56 px (22 %), or 78 px in the retry state (30 %).
  - The Submit dialog is 220 of 256 px and fully reachable.
- **Installability.** Chromium `Page.getInstallabilityErrors` returns `[]` and `getAppManifest` returns no errors. The manifest is `application/manifest+json`, `standalone`, `id=/`, `start_url=/?app=1`. Icons:
  - 192 and 512 are real 192²/512² PNGs (602 B / 2.6 KB), opaque and full-bleed;
  - in the maskable 512, the artwork reaches at most about 134 px from the centre, inside the 205 px safe-zone radius;
  - `apple-touch-icon` is the 192 PNG (opaque, so iOS adds no black fill).
  - `theme-color` is set for light and dark.
  - Not present: `screenshots` (Chrome's richer install sheet) and a `shortcuts` list. Both optional.
- **404 and offline.** Unknown routes (`/nope-404`, `/p/does-not-exist`, `/exams/amc10/1999z`, `/sitemap.xml`) return status 404 with "Not found · Trainer" and the description "Page not found.". `/offline` has `robots=noindex`. A never-visited page offline gets the precached offline page (both engines).
- **SW sizes.**
  - Per release: 41 entries, 377 KB raw (35 assets plus the 6 shell entries), up from 34 + 6 / 292 KB in round A.
  - After browsing one release: 50 entries / 574 KB.
  - Worst case on disk after an update: 1.17 MB of caches (Chromium `usageDetails`).
- **Update timing.** Swap times were 0.28–0.36 s in Chromium and 0.4–1.0 s in WebKit. No UI says that a new version took over. That is acceptable now that the old tab keeps working (verified).
- **Metadata.** Every route has a unique title and its own description, plus `og:title` / `og:description` / `og:type` and `lang="en"`. There is no canonical, `og:url` or `og:image` while `site` is the placeholder. `robots.txt` is `Allow: /` with no Sitemap line.

## 4. What needs a real device

| Check | Device | Steps |
|---|---|---|
| WB-02 on Safari | iPad with Magic Keyboard (or a Mac), Safari | Open `/p/o-0001` at a size where the choices reach the bottom bar (iPad portrait, page scrolled so choice A is just above the bar). Tab to A and press ↓. **Pass:** B gets a visible ring and is above the action bar. Today's expectation is no ring, with B behind the bar. Then turn on Settings → Safari → "Press Tab to highlight each item" and confirm the skip link is the first stop. |
| WB-04 on Safari | Same | `/exams/amc10/2023a` → *Practice untimed*. Tab into row 1, press →. **Pass:** A is selected and "1/25 done" shows. Expected today: nothing happens; ← selects E. |
| WB-01 | Android phone with a Bluetooth keyboard, or desktop Chrome at 400 % zoom | `/problems` → *Filters*, then Tab down the sheet. Each focused checkbox should stay above the *Clear all / Show n* bar. |
| WB-03 offline after two deploys | Android Chrome (installed app) | Install and open three problem pages. Deploy twice (any change, so the release id changes; see WB-06), opening the app once after each deploy. Wait more than 5 minutes, so the HTTP cache no longer hides the effect. Go to airplane mode and open those problem pages. **Expected today:** "You're offline" and system fonts. |
| WA-07 (HTTP on the LAN) | Phone on the same Wi-Fi | The permission system refused binding `0.0.0.0` here. Run `wrangler dev --ip 0.0.0.0 --port <p>` and open `http://<LAN-IP>:<p>/settings`. **Expected (WA-07 fix):** one https sentence, no *Ask the browser to keep my data* button, the usage line "storage size isn't available over http://", and *Download a backup* present. Answer a sheet row and reload: it is kept (IndexedDB works over HTTP). The Windows firewall rule for `workerd.exe` on Public networks must allow inbound. |
| Forced colours on Windows | Windows 11, Edge, Contrast themes "Night sky" and "Desert" | The steps from WA-01 (choose B on row 1 and on `/p`; check the nav), plus WB-07: the difficulty badge segments. |
| iOS keyboard and the action bar | iPhone, Safari | As in round A §6, now without `interactive-widget`. Tap the `/p/o-0002` field. Safari should scroll the field above the keyboard; "Go" submits; after the keyboard closes, the bar is back at the bottom. |
| Firefox | Any desktop or Android with Firefox | It could not run here. Run the reflow states at 320 px and 400 % zoom and the `/p` keyboard flow. Firefox wraps radio arrows like Chromium, so WB-04 should not reproduce there. |

## 5. Public-deploy readiness checklist

**Domain and URLs:**
- [ ] Choose the domain and set `site` in `apps/web/astro.config.mjs` (today `https://trainer.invalid`). This one switch turns on:
  - `canonical`, `og:url` and `og:image` (`layouts/Base.astro:39-58`);
  - the `Sitemap:` line in `robots.txt`;
  - `/sitemap.xml`.
- [ ] After the first real build, check:
  - `dist/client/sitemap.xml` exists. Its `getStaticPaths` reads `import.meta.env.SITE` while `GET` reads `site`; both must see the domain;
  - canonicals are absolute and have no trailing slash (`trailingSlash: 'never'`);
  - `og:image` resolves.
- [ ] Leave `/404` and `/offline` out of canonical, `og:url` and the sitemap, and add `noindex` to the 404 page (WB-08). The sitemap already leaves them out; it does list `/settings`, which is fine, or drop it.
- [ ] Add `twitter:card=summary`, and consider a 1200 × 630 `og:image` (today it is the square 512 icon).

**Cloudflare and hosts:**
- [ ] Bind the custom domain in `wrangler.jsonc` (`routes` / `custom_domain`). Decide `workers_dev`: either turn it off for production or redirect the `*.workers.dev` host to the domain, so the same pages aren't served under two hosts.
- [ ] Preview environment (`env.preview`): serve `X-Robots-Tag: noindex` or `Disallow: /`, so the preview host isn't indexed. The same applies to any Quick Tunnel or LAN host. Today `robots.txt` allows everything everywhere.
- [ ] HSTS: set `Strict-Transport-Security` (zone setting or `_headers`) once the domain serves HTTPS only.

**Data:**
- [ ] D1: run `wrangler d1 create trainer` and `trainer-preview`, and replace both `database_id: 00000000-…` values. Apply `packages/db/migrations`. M1 never queries D1, but deploy validates the binding.

**Rate limit:**
- [ ] Confirm `ratelimits` `namespace_id` 1001 (production) and 1002 (preview) on the account. Check that 30 requests a minute per `CF-Connecting-IP` on `/api/grade` and `/api/solution` is right for shared school networks: one classroom behind one NAT shares the limit. Consider 60–120, or a per-IP plus per-exam key.
- [ ] Make sure `TRAINER_RL_OFF` is never set in `wrangler.jsonc` `vars`, in dashboard variables, or by a CI `--var` (it isn't today). A deployed-preview smoke test should assert a 429 after 31 quick calls.

**Service worker:**
- [ ] Make each deploy get a new cache name (WB-06).
- [ ] Keep runtime-cached pages, fonts and diagrams across releases (WB-03).
- [ ] Decide whether to show "Updated: reload when convenient".

**Content and licensing:**
- [ ] Remove the "Fixture data: answer key not verified" banner and fixture exams before going public, or make sure it shows only while fixtures are loaded.

**Headers:**
- [ ] `_headers` is sound (immutable `/_astro`, `/idx`, `/d`; `sw.js` no-cache; HTML 300 s plus SWR). Once the domain is live, re-run `csp.spec` against it.

**Verification on the real host:**
- [ ] Lighthouse PWA/SEO on the real host, and an install test on Android and iOS.
- [ ] WA-07 over plain HTTP no longer applies on a public HTTPS domain. Keep it for LAN use.

## 6. Servers and browsers

**Stopped:**
- wrangler on 4730;
- the throttle proxy on 4731;
- each per-release wrangler on 4731, which the script started and stopped.

At the end nothing was listening on 4730 or 4731, and no Playwright browser process was left.

**Cleanup:** I removed the `node_modules` junction I made in the scratchpad (the link only; the repository's `apps/web/node_modules` is intact).

**Not touched:** 4321, 4322, the visual reviewer's 4710, and the user's Chrome. I made no tunnel or outside connection.
