# Website QA (UX round, 2026-11-18)

Reviewer: website-qa agent (did not write this code). Build: `apps/web/dist` as committed (not rebuilt). Servers:
`wrangler dev` on 127.0.0.1:4630 (`TRAINER_RL_OFF:1`), `wrangler dev --ip 0.0.0.0` on 4631 (rate limit **on**), and
later a local TLS proxy on 127.0.0.1:4631 in front of 4630 that acts as a tunnel stand-in. No tunnel was opened,
the trycloudflare host was never contacted, and 4321/4322 were never touched. Playwright 1.65.1, Chromium headless
shell 1255 and WebKit 2388. Firefox wasn't tried. Scripts and raw output:
`C:\Users\cslha\AppData\Local\Temp\claude\ed1510a21ea731c3\36d64c92-e8c5-4b43-81a4-32b8eb1b801a\scratchpad\webqa\`
(`access.mjs`, `https-probe.mjs`, `tlsproxy.mjs`, `matrix.mjs`, `matrix.json`, `access.log`). Screenshots:
`docs/reviews/ux/shots/website/`. Earlier reviews (ui-A, ui-B) and their fixes are not reported again.

## 1. Summary

**Access-mode verdict: use HTTPS. Plain-HTTP LAN works only partly.** Over `http://192.168.134.109:4631`, pages
load, the CSP has no violations, grading works and IndexedDB saves answers in both Chromium and WebKit. The page is
not a secure context, though, so there is no service worker (no offline use, no install), no
`navigator.storage` (data can't be persisted, and Settings blames "this browser"), no clipboard API and no wake
lock. Every LAN device also shares one 30-a-minute grading bucket, and any client can get out of it by sending its
own `CF-Connecting-IP`. On this machine, other devices can't connect at all yet: Windows Firewall has an inbound
**Block** rule for `workerd.exe` on the Public profile, and the Wi-Fi network is set to Public (a school network,
which may also isolate clients). Behind an HTTPS proxy with a non-localhost host, everything works: a secure
context, the service worker registered and in control, offline pages, persist, the manifest resolving to that host,
and grading returning 200. The code makes no localhost assumptions. The real risks are the Quick Tunnel's changing
hostname, which strands each student's saved data and installed app on an old origin, and a few things to settle
before a public deploy (section 5).

Device matrix: no horizontal scroll and no clipped content on any of the 11 routes × 12 profiles. axe (WCAG 2.2
AA) found 0 violations on every route at Pixel 7 and 1366 px. The 404 page returns status 404. The remaining issues
are touch targets under 44 px, missing SEO basics (robots.txt, canonical, Open Graph), and one input hint.

## 2. Access from other devices

### What was tested

| Mode | How | Secure context | SW | `storage.persist` | Clipboard / wake lock | Grade via UI | Offline (visited / unvisited) | CSP violations |
|---|---|---|---|---|---|---|---|---|
| Loopback `http://127.0.0.1:4630` (Chromium) | direct | yes | registered, controls page | yes | yes / yes | 200 | Exams from cache / "You're offline" page | 0 |
| LAN `http://192.168.134.109:4631`, Chromium desktop | real bind on 0.0.0.0, loaded via Wi-Fi IP | **no** | **absent** (`navigator.serviceWorker` undefined) | **absent** | **absent** / **absent** | 200 | browser error page / browser error page | 0 |
| LAN, Pixel 7 profile (Chromium) | same | no | absent | absent | absent | 200 | error / error | 0 |
| LAN, iPhone 15 profile (WebKit) | same | no | absent | absent | absent | 200 | WebKit error / error | 0 |
| Proxy host, plain HTTP (`http://trainer-tunnel.test` → 4630 via `--host-resolver-rules`) | foreign Host header | no | absent | absent | absent | 200 | error / error | 0 |
| **HTTPS proxy stand-in** (`https://trainer-tunnel.test` → local TLS proxy on 4631 → 4630; proxy keeps the Host, adds `X-Forwarded-Proto: https`, `X-Forwarded-For`, `CF-Connecting-IP`, like cloudflared + the edge) | self-signed cert, `--ignore-certificate-errors` | **yes** | **registered, scope `https://trainer-tunnel.test/`, controls page** | yes (headless answers "not granted", which is expected) | yes / yes | **200** (browser sent `Origin: https://trainer-tunnel.test`) | **Exams from cache / "You're offline"** | 0 |

Manifest over the HTTPS stand-in resolves to `start_url https://trainer-tunnel.test/?app=1` and
`scope https://trainer-tunnel.test/`. Both are root-relative, so they follow whatever host serves them. The only
console line was a single `net::ERR_FAILED` from the worker's offline fallback, which is expected.

Note: Chromium headless shell ignores `--unsafely-treat-insecure-origin-as-secure` (tried with a normal and a
persistent profile), and full `chrome.exe` would not start here (`spawn UNKNOWN`). The HTTPS case was therefore
run through a real local TLS proxy instead.

### Curl probes (Host / Origin / proxy headers, `POST /api/grade`)

| # | Request | Status |
|---|---|---|
| 1 | Loopback, `Origin` = own origin | 200 |
| 2 | `Host: abc-def.trycloudflare.test`, `Origin: https://abc-def…`, `X-Forwarded-Proto: https`, `CF-Connecting-IP` | 200 |
| 3 | Same Host and https Origin, no `X-Forwarded-*` | 200 |
| 4 | Same Host, **http** Origin | 200 |
| 5 | `Host: 127.0.0.1:4630` (proxy rewrote Host), `X-Forwarded-Host: abc-def…`, `Origin: https://abc-def…` | **403** |
| 6 | LAN IP, matching Origin | 200 |
| 7 | `Origin: https://evil.test` | 403 |
| 8 | No Origin | 403 |
| 9 | `GET /exams` with a foreign Host | 200 (no host allow-list in wrangler/workerd/Astro static output) |

Why 3 and 4 pass in dev: wrangler's dev ProxyWorker (`wrangler-dist/cli.js`, `rewriteUrlRelatedHeaders`)
rewrites every request header containing a URL with the outer request's host, including `Origin`, to the inner
`http://127.0.0.1:<port>` before the Worker sees it. So in `wrangler dev`, `sameOrigin()`
(`apps/web/src/lib/grade.ts:131-139`) in practice only compares hosts, and the scheme is ignored. That is why
grading works through the Quick Tunnel. In production on Workers, `request.url` is `https://<host>/…` and the
browser's Origin matches exactly. Case 5 is the one real trap. A reverse proxy that replaces Host with the upstream
address (nginx's default `proxy_pass` without `proxy_set_header Host $host`, or `cloudflared --http-host-header`)
gets a 403 on every grade and every hint. `X-Forwarded-Host` is not honoured, and it shouldn't be.

Astro's own `security.checkOrigin: true` (`apps/web/astro.config.mjs`) only checks form content types. JSON POSTs
are not affected.

### Rate limit behind a proxy and on the LAN (4631, limiter on)

- With no `CF-Connecting-IP`, 32 requests in a row from the LAN IP gave 200 ×29, then 429. One earlier request had
  already used the bucket, so the cut-off is exactly 30 a minute in the shared `grade:noip` bucket
  (`grade.ts:217`).
- Straight afterwards, `CF-Connecting-IP: 198.51.100.1` got 200, 200 (a fresh bucket), and `X-Forwarded-For` alone
  got 429 because it is ignored.
- `/api/solution` has its own scope (`solution:noip`) and was still 200.

So: behind Cloudflare (a real deploy, or a Quick Tunnel, where the edge sets `CF-Connecting-IP` and overwrites
any value the client sent), limiting works per client. On a LAN, or behind any non-Cloudflare proxy, **all
students share one 30/min bucket**. One timed AMC sheet costs one grade request, but on-screen practice costs one
per Submit, so a class of 10 practising together will hit "Too many tries in a short time" within a minute. **Any
client can also get past the limit by setting `CF-Connecting-IP` itself.** The user's tunnel server
(`wrangler dev --port 4322 --ip 127.0.0.1 --tunnel`, read from the process list, not contacted) runs with the
limiter on, but it is fine because the edge supplies the header.

### What breaks and why (plain HTTP on the LAN)

| Feature | Over LAN HTTP | Cause | Effect for the student |
|---|---|---|---|
| Service worker / offline | Not available | `navigator.serviceWorker` exists only in secure contexts. `Base.astro:100` guards for this, so there are no errors | No offline pages, no precache. Reloading with no signal shows the browser's error page |
| Install (PWA) | Chromium: no `beforeinstallprompt` (needs HTTPS). iOS: the Add to Home Screen card still shows | `InstallPrompt.tsx` / `local/install.ts` don't check `isSecureContext` | An iOS Home Screen app made over HTTP has no offline support and is tied to an IP that may change |
| `storage.persist()` / estimate | Not available | `navigator.storage` is `[SecureContext]` | Settings says "Not protected yet…", and *Ask the browser to keep my data* answers "not supported by this browser" (`StorageStatus.tsx:29`), which is wrong. It's the connection, not the browser (WEB-04) |
| Clipboard (transfer code) | Not available | `navigator.clipboard` is secure-only | Falls back properly: selects the code and says "Select the code and copy it." (`MoveProgress.tsx:113-121`) |
| Screen wake lock in timed exams | Not available | secure-only | The screen may sleep during a timed exam. Silent (guarded at `AnswerSheet.tsx:208`) |
| `Cross-Origin-Opener-Policy` | Ignored (console warning) | COOP needs a trustworthy origin | None in M1 |
| IndexedDB, CompressionStream, grading, CSP | Work | — | Answers save and grade normally |
| Data across modes | Separate | Storage is per origin: `http://192.168.134.109:4631`, the tunnel's `https://*.trycloudflare.com` and the future domain are three different stores | Answers saved in one mode aren't visible in another. They must be moved with Settings → backup/transfer |

### Tunnel/proxy host specifics

- **The Quick Tunnel hostname changes on every restart** (PLAN.md). Every restart is a new origin, so a student's
  saved answers, drafts, the persist grant and any installed Home Screen app stay behind on the old hostname, which
  no longer resolves. This is the main problem with the current way of sharing (WEB-01).
- The LAN IP is a DHCP lease on a school network, so the same problem applies to LAN use when the lease changes.
- No absolute URLs reach the client: no canonical, no OG, no `trainer.invalid` in `dist/client`. `site:
  'https://trainer.invalid'` (`astro.config.mjs`) is used only at build time. CSP is `'self'`-based and works on
  any host. The service worker checks `self.location.origin` (`sw-source.ts:118`). Cookies: none.
- `/cdn-cgi/*` local explorer: the handover reports a 404 through the tunnel. Not re-checked, because I didn't
  contact the tunnel.

### Recommendation

1. **For sharing now: use the HTTPS tunnel, not the LAN.** It is the only mode where offline use, install and
   persistence work. To stop data being lost on restarts, either keep the tunnel window open for the whole time the
   students use it, or replace the Quick Tunnel with a **named** Cloudflare tunnel or `wrangler deploy --env
   preview`, so the hostname (and the origin) stays the same. Tell students to use *Download a backup* before any
   change of link.
2. **Don't promote the LAN mode.** If it is used anyway (same room, no internet): the user would have to allow
   `workerd.exe` inbound on the network profile in use (it is blocked now, and I did not change it), and the
   school Wi-Fi may isolate clients regardless. Treat it as online-only, with no install, and start the server with
   `--var TRAINER_RL_OFF:1` so the class doesn't share one 30/min bucket. Only do that on a trusted LAN.
3. **Before a real public deploy** (section 5).

## 3. Device × page matrix

Profiles: iPhone SE, iPhone 15, iPad Mini portrait, iPad Mini landscape and iPad Pro 11 in WebKit; Pixel 7,
Galaxy S9+ (the S-series profile Playwright ships), 320×640 touch, 1366×768, 1920×1080 and 200 % zoom (683×384 @2x)
in Chromium; plus 1366×768 in WebKit. "pass" means status as expected, no horizontal scroll, no element past the
viewport except inside designated scroll regions, and no clipped content in the screenshots checked.

| Page | Phones (SE, 15, Pixel 7, S9+, 320) | iPad Mini P / L, iPad Pro | 1366 / 1920 (Chromium), 1366 WebKit | 200 % zoom |
|---|---|---|---|---|
| `/` | pass, WEB-07 | pass, WEB-07 | pass | pass |
| `/exams` | pass, WEB-07 | pass | pass | pass |
| `/exams/amc10/2023a` | pass, WEB-06, WEB-07 | pass, WEB-06 | pass | pass |
| `/problems` | pass, WEB-07 | pass; L: WEB-08 | pass | pass |
| `/p/o-0001` | pass, WEB-06, WEB-07 | pass | pass | pass |
| `/p/o-0005` (choice diagrams) | pass, WEB-06 | pass | pass | pass |
| `/settings` | pass (WEB-04 on HTTP only) | pass | pass | pass |
| `/about/difficulty` | pass, WEB-07 | pass | pass | pass |
| `/about/sources` | pass | pass | pass | pass |
| `/offline` | pass, WEB-07 | pass | pass | pass |
| 404 (`/nope-404`) | pass (status 404) | pass | pass | pass |

Also checked: axe (wcag2a/aa, 21aa, 22aa) on all 11 routes at Pixel 7 and 1366, **0 violations**. Forced colours
plus reduced motion on `/p/o-0001`: no overflow. A text-spacing override could not be injected because the CSP
blocks `addStyleTag`, which is correct. It needs a bookmarklet or extension on a real device (section 6). Orientation
change wasn't scripted; the visual and technical reviews cover state on reload.

## 4. Findings

| ID | Area | Device / browser | Severity | Repro | Expected vs actual | Cause (file:line) | Fix |
|---|---|---|---|---|---|---|---|
| WEB-01 | Access / data | All, via Quick Tunnel | **Major** | Save answers on `https://<x>.trycloudflare.com`; restart the tunnel window; open the new link | Expected: progress is still there. Actual: new origin, empty store; an installed app points at a dead host | The Quick Tunnel hostname is random per run (PLAN.md handover); browser storage is per origin | Use a stable host (named tunnel or `wrangler deploy --env preview`) for anything students rely on; until then, tell users to back up before a link change |
| WEB-02 | Access / API | LAN or any non-Cloudflare proxy | **Major** (when shared on a LAN) | 30+ grade requests a minute from different LAN devices | Expected: a limit per student. Actual: every device shares `grade:noip`, so the 31st request in a minute gets 429 for everyone | `grade.ts:217` keys only on `CF-Connecting-IP`, falling back to `noip` | Fine on Cloudflare. For LAN use, run with `TRAINER_RL_OFF:1` (trusted network only), or key the dev fallback on the socket address. Don't add `X-Forwarded-For`; it can be forged |
| WEB-03 | Access / API security | Direct-to-origin (LAN, or a deploy reachable other than through Cloudflare) | Minor (M1: stateless grader) | `curl -H "CF-Connecting-IP: <any>"` against 4631 | Expected: the client can't choose its bucket. Actual: each forged value gets a fresh 30/min | Header trusted unconditionally (`grade.ts:217`) | On Workers the edge overwrites it, so nothing to do. Never put the Worker behind another proxy without stripping the header |
| WEB-04 | Storage copy | Any browser over plain HTTP (LAN) | Minor | Open Settings over `http://192.168.134.109:4631` → *Ask the browser to keep my data* | Expected: "this connection isn't secure, so the browser can't keep data / install". Actual: "not supported by this browser", and the headline only says "Not protected yet" | `local/src/persistence.ts:38` records `unsupported` when `navigator.storage` is missing; `StorageStatus.tsx:29` wording | When `!isSecureContext`, show "Open the site over https:// to protect your data and use it offline." |
| WEB-05 | Access / API | Behind a Host-rewriting proxy | Minor (config trap) | Proxy that sends `Host: 127.0.0.1:port` upstream (curl probe 5) | Expected: grading works. Actual: 403 "cross-origin request refused" on every grade and hint | `sameOrigin()` compares Origin to `request.url`, which follows Host (`grade.ts:131-139`) | Keep it that way (it's the CSRF guard). Document that any proxy must keep the public Host (cloudflared's default does; nginx needs `proxy_set_header Host $host`) |
| WEB-06 | Touch targets | All phones/tablets | Minor | Measure on `/p/o-0001`, `/p/o-0005`, exam page | Expected: ≥ 44 px tall. Actual: breadcrumb links 24 px (`Problems` 56×24, `Exams` 39×24, `AMC 10` 46×24), *Enlarge figure* 91×24 / 174×24, *Show answer…* 186×24, the `<summary>` toggles "Description of figure" / "Curve as a table" 24 px tall | Link-style buttons and summaries with no min-height (`styles/components.css`) | `min-height: 44px` (or padding so the hit area is 44) on the breadcrumb, the plate controls, `.btn-link` and the `summary` elements at coarse pointers (`@media (pointer: coarse)`) |
| WEB-07 | Touch targets | All | Polish | Footer on every page; `/offline` links | Expected: ≥ 44 px (≥ 24 px WCAG 2.5.8 minimum is met by spacing; axe passes). Actual: footer links 17 px tall (118×17, 155×17, 48×17); offline links 19 px | `.footer` link styling (`styles/base.css`) | Give the footer list items 44 px row height on coarse pointers |
| WEB-08 | Touch targets | iPad Mini landscape (and any width where the histogram shows) | Minor | `/problems` difficulty histogram | Expected: 44 px wide bars. Actual: bar buttons 26×40 | Bar width from the bin count (`BankFilter.tsx` histogram) | Make the hit area larger than the drawn bar (padding or a pseudo-element), or merge bins on narrow layouts |
| WEB-09 | On-screen keyboard | Phones | Polish | AIME field on `/p/o-0002` | Expected: Enter submits a single answer, so the key should read "Go"/"Done". Actual: `enterKeyHint="next"` everywhere | `islands/AnswerInput.tsx:60` | `enterKeyHint={inSheet ? 'next' : 'go'}` |
| WEB-10 | Metadata | Crawlers / link previews | Minor (before public launch) | `GET /robots.txt`, `/sitemap.xml`, `/favicon.ico` → 404; no `<link rel=canonical>` or `og:*` on any page | Expected: robots.txt + sitemap, a canonical on the final domain, OG title/description/image for shared links. Actual: none; 6 of 11 pages use the generic site description | `apps/web/public/` has no robots.txt; `Base.astro` has no canonical/OG; `site: 'https://trainer.invalid'` | When the domain is known: set `site`, add `@astrojs/sitemap` or a static robots.txt, canonical + OG in `Base.astro`, page descriptions for `/exams`, `/problems`, `/settings`, `/about/*`; add `/favicon.ico` (browsers ask for it) |
| WEB-11 | Access / firewall | Other devices on the Wi-Fi | Info (environment, not code) | Phone on the same Wi-Fi opens `http://192.168.134.109:<port>` | Expected: the page loads. Actual (from config): inbound blocked | Windows Firewall rule "workerd" = **Block**, Inbound, Public, for `node_modules\.pnpm\@cloudflare+workerd-windows-64@1.20261117.1\…\workerd.exe`; the Wi-Fi profile is Public | The user's choice. Not changed. Only matters if LAN mode is wanted; the tunnel is not affected (cloudflared connects outbound) |

Weights (for the performance pass, measured from `dist`): HTML 10–45 KB per page (landing 45 KB, `/p/o-0001`
30 KB), CSS 23.7 KB shared plus 25 KB KaTeX on problem pages, fonts 26 woff2 files, 383 KB in total but loaded per
face on demand, and `local.Du-8Oerg.js` 113 KB loaded on interaction. Caching: `_astro`, `idx` and `d` are
immutable for 1 year, HTML 300 s plus SWR, `sw.js` no-cache. That is reasonable. No throttled LCP/CLS run was done
this round. The technical QA covers perf (`e2e/perf.spec.ts`).

## 5. Before a real public deploy

1. **A stable HTTPS domain** (Workers custom domain or `*.workers.dev`), then never change it: the origin is the
   student's data. Set `site` in `astro.config.mjs` to it (WEB-10).
2. **Rate limit**: verify `API_RL` `namespace_id` 1001/1002 on the account (wrangler.jsonc already notes this).
   Check that `TRAINER_RL_OFF` isn't set in the dashboard vars. Keep the Worker reachable only through Cloudflare
   (WEB-03).
3. **D1** `database_id` is still the all-zero placeholder in `wrangler.jsonc`. M1 never queries it, but a deploy is likely
   to fail on an unknown database id (not tested, since deploying is out of scope). Run `wrangler d1 create`
   first, or remove the binding for M1.
4. **Don't put another proxy in front** without keeping Host (WEB-05).
5. **Headers**: `_headers` doesn't send HSTS. Cloudflare can add it at the zone (Always Use HTTPS + HSTS). Turn
   that on once the domain is final.
6. **SEO/metadata**: robots.txt, sitemap, canonical, OG, favicon.ico (WEB-10).
7. **Data move**: if anyone used the tunnel or LAN links, tell them to use Settings → *Download a backup* /
   transfer code to bring answers to the new domain (WEB-01).

## 6. What needs a real device

| Check | Device | Steps |
|---|---|---|
| LAN reachability | Any phone on the same Wi-Fi | Allow `workerd.exe` through the firewall if LAN mode is wanted (the user's decision). Run `wrangler dev --ip 0.0.0.0 --port 4631 --var TRAINER_RL_OFF:1` in `apps/web`, then open `http://192.168.134.109:4631` on the phone. If it times out with the firewall allowed, the school Wi-Fi isolates clients |
| Install + offline on iOS | iPhone, Safari, over the HTTPS link | Open `/`, answer one problem, Share → Add to Home Screen, open the icon (it should start at `/?app=1`, standalone, no Safari chrome; status bar colour matches the theme). Turn on Airplane mode, reopen, visit Exams (cached) and an unvisited page (should show "You're offline") |
| Install on Android | Pixel/Galaxy, Chrome, HTTPS link | After the 2nd visit, the *Install* card should appear; install, check the maskable icon isn't cropped, then check offline as above |
| Persistence prompt | Android Chrome / desktop Firefox | Settings → *Ask the browser to keep my data*: Chrome answers on its own heuristics, Firefox shows a permission prompt; Settings should then show "granted" |
| Wake lock in timed exam | Phone with a short screen timeout | Start a timed AMC exam over HTTPS, leave it untouched past the timeout: the screen should stay on. Over LAN HTTP it will sleep (expected) |
| On-screen keyboard | iPhone + Android | `/p/o-0002` AIME field: numeric keypad appears; the field and Submit stay visible above the keyboard; Enter key label (WEB-09) |
| Text spacing | Any browser with a text-spacing bookmarklet/extension | Apply the WCAG 1.4.12 spacing on `/p/o-0001` and an exam sheet: nothing is clipped or overlapping |
| Safe areas | iPhone with a notch, landscape, installed app | The top bar and sticky sheet header shouldn't sit under the notch or home indicator (no `viewport-fit=cover` is set, so iOS should inset the page; confirm) |
