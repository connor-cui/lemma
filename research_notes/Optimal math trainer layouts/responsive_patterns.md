# Responsive and adaptive layout patterns for a cross-device web app (as of Nov 2026)

Scope: layout guidance for a competition math trainer (problem pages, a 25-question answer sheet, a filterable problem bank, settings) across phone, foldable, tablet, laptop and wide desktop, in the browser or installed as a PWA.

Note on sourcing: items marked **[not fetched this session]** are well-established platform facts I am confident in but did not re-open during this research pass. The report writer should treat them as lower confidence or check them. Everything else was read from the cited page.

## 1. Window size classes and canonical layouts (Material 3, Apple HIG, Fluent 2)

### Takeaway
Material 3 / Android gives the most usable numeric scheme for a web app: compact <600, medium 600–839, expanded 840–1199, large 1200–1599, extra-large ≥1600 (dp is roughly CSS px). Show one pane below 840, two panes at 840 and up, and pick the layout from the available window width, not the device type. Apple and Microsoft agree on the "window, not device" rule. Apple only gives compact/regular classes with no web-usable pixel values. Fluent 2 uses a different, finer scale: 320/480/640/1024/1366/1920.

### Cited Findings
- **Material/Android width classes:** Compact <600dp (99.96% of phones in portrait); Medium 600–839dp (93.73% of tablets in portrait, most unfolded foldable inner displays in portrait); Expanded 840–1199dp (97.22% of tablets in landscape); Large 1200–1599dp (large tablet displays); Extra-large ≥1600dp (desktop displays). — [Android Developers: Use window size classes](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes)
- **Height classes:** Compact <480dp (99.78% of phones in landscape); Medium 480–899dp; Expanded ≥900dp (94.25% of tablets in portrait). Android notes that phones and open flip phones in landscape are often medium width but compact height, "in which case two pane layouts are not practical." — [Android Developers: Use window size classes](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes)
- Size classes "are explicitly not determined by the size of the device screen" and "are not intended for isTablet-type logic". They change at runtime with split-screen, ChromeOS resizable windows, and folding or unfolding. Large and extra-large were added "to better target desktop and connected displays." — [Android Developers](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes)
- Testing advice: if you already have a compact layout, optimize for expanded width first, then decide whether medium needs its own layout. — [Android Developers](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes)
- **Pane counts:** 1 pane for compact and medium, 2 for expanded and large, 2–3 for extra-large. This is SAP Fiori's copy of the Material guidance. In list-detail, the list pane has a fixed width and the detail pane is flexible. — [SAP Fiori for Android: Canonical Layouts](https://www.sap.com/design-system/fiori-design-android/v26-4/foundations/adaptive-layout/canonical-layouts)
- **List-detail canonical layout:** at expanded width, list and detail sit side by side. At medium and compact, the app shows one pane at a time, and Back returns from detail to list. Resizing must keep state: going expanded to narrow keeps the *detail* visible; going narrow (detail open) to expanded shows both panes with the item highlighted; going narrow (list open) to expanded shows the list plus a placeholder detail. — [Android Developers: Canonical layouts](https://developer.android.com/develop/ui/compose/layouts/adaptive/canonical-layouts)
- **Supporting pane canonical layout:** the primary area takes "typically about two thirds" of the window. Compact: supporting content goes below the main content or in a bottom sheet. Medium: split 50/50. Expanded: 70% main / 30% supporting. The supporting content "is meaningful only in relation to the primary content", which is the line between this and list-detail. — [Android Developers: Canonical layouts](https://developer.android.com/develop/ui/compose/layouts/adaptive/canonical-layouts)
- **Feed canonical layout:** a grid of equivalent items that goes from one column to many. The reference sample uses adaptive columns with a 180dp minimum cell width ("as many columns as can fit"). — [Android Developers: Canonical layouts](https://developer.android.com/develop/ui/compose/layouts/adaptive/canonical-layouts)
- A Flutter Material layout package defaults its two-pane breakpoint to 840 (expanded), so medium windows stay single-pane. — [pub.dev material_layout changelog](https://pub.dev/packages/material_layout/changelog)
- **Apple HIG:** every dimension is either compact or regular, and iOS/iPadOS apps "can exist in every combination of size classes." "Determine layout based on size classes, not device type or orientation." Size classes cover iPad multitasking window resizing and Mac. Apple advises keeping functionality the same as size classes change, and "Consider taking advantage of larger spaces to switch from a tab bar to a sidebar." The system's layout guides apply standard margins and "restrict the width of text for optimal readability", but the page gives no numbers for them. — [Apple HIG: Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
- **Apple HIG (macOS):** "Avoid placing controls or critical information at the bottom of a window." visionOS: button centers at least 60pt apart. — [Apple HIG: Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
- **Fluent 2 (Microsoft) breakpoints:** small 320–479, medium 480–639, large 640–1023, x-large 1024–1365, xx-large 1366–1919, xxx-large ≥1920 px. Uses a 4px base unit for gutters and a common 12-column grid. Names five responsive techniques: reposition, resize, reflow, show/hide, re-architect. The page gives no max widths and no numeric margins. Its "Breakpoint" column does not match its range column. — [Fluent 2: Layout](https://fluent2.microsoft.design/layout)
- Other implementations labelled "Fluent" (Fluent UI Blazor: xs<600, sm<960, md<1280, lg<1920, xl<2560) are not Fluent 2 guidance. — [Fluent UI Blazor Grid](https://fluentui-blazor.azurewebsites.net/Grid)

### Inferences
- A practical web breakpoint set that matches Material and ignores device type: `600px`, `840px`, `1200px`, `1600px` (width), plus a `max-height: 479px` check that pushes phones in landscape back to a single pane.
- How the trainer's screens map onto these:
  - **Problem page** is a *supporting pane* layout. The problem text and diagram are primary. The answer choices, timer, hints and scratch area are supporting. Compact: stack, with the answer bar pinned at the bottom. Medium: 50/50 or stacked. Expanded and up: about 65–70% problem, 30–35% answer sheet or hint panel.
  - **Problem bank** is *list-detail* plus filters. Below 840: filters in a sheet or full-screen dialog, list only, and tapping a row opens the problem full screen. At 840 and up: a fixed-width list (or a filters rail) with a flexible detail preview. At 1600 and up: room for three regions (filters, list, preview).
  - **25-question answer sheet** is a *feed/grid*. Use auto-fill columns with a minimum cell size, e.g. `grid-template-columns: repeat(auto-fill, minmax(48px, 1fr))` for compact bubbles (5×5 on phones). On wide screens it can sit as a persistent side pane next to the problem.
  - **Settings** is one capped-width column at every size. At expanded width and up it can become list-detail (categories on the left).
- Apple's tab-bar-to-sidebar switch matches Material's nav bar → rail → drawer progression. Bottom nav on compact, a rail or sidebar from 600 or 840 up.

### Gaps
- I could not fetch m3.material.io pages (they render client-side and returned 404 to the fetcher). I did not verify Material's exact margins and spacers (16dp compact / 24dp medium+ and a 24dp pane spacer are widely quoted), the 360dp fixed list pane width, or the official nav bar/rail/drawer per class from the primary source.
- Apple's HIG gives no point values for iPad Split View, Slide Over, Stage Manager or iPadOS 26 windowing widths. I found no Apple source mapping these to web CSS pixel widths. The web app should just respond to `innerWidth` and container size.

## 2. Thumb zone and reachability; bottom bars, sticky answer bars, sheets vs side panels vs dialogs

### Takeaway
Hoober's research shows people move their grip often and touch most accurately at the center of the screen (about 7 mm error), less so at edges (9 mm) and least at corners (12 mm). The bottom corners are not a magic "easy zone". NN/g explicitly rejects the claim that bottom sheets help reachability. Put primary actions (Submit/Next) in a persistent bottom bar on phones because it's predictable and always visible. Use bottom sheets only for short, transient tasks, and use side panels on wide windows.

### Cited Findings
- Hoober's 2013 field study observed about 1,333 people using phones in public places, and found grips change often. In one breakdown, 49% used one hand and 36% cradled the phone. The study is observational, and Hoober doesn't call it scientific. — [UXmatters: How Do Users Really Hold Mobile Devices? (Hoober, 2013)](https://uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php)
- Touch accuracy varies from about 7 mm at the center of the screen to 12 mm at the corners (Hoober, 2017). — [UXmatters: Design for Fingers, Touch, and People, Part 3](https://www.uxmatters.com/mt/archives/2017/07/design-for-fingers-touch-and-people-part-3.php)
- Zone values: 7 mm center, 9 mm edges, 12 mm corners. Hoober's rule of thumb for target size: "8 mm if you have to, 10 mm if you possibly can." — [Hoober: Designing for Touch](https://armadillo-grouper-76zf.squarespace.com/publications/designing-for-touch); [Hoober slides: Fingers, Thumbs & People](https://www.slideshare.net/slideshow/fingers-thumbs-people-15-minute-version/45839635)
- The widely shared "thumb zone" heat map (Smashing 2016) is contested. Secondary sources claim Hoober later called it wrong, but I could not verify that from a primary source. — [Smashing: The Thumb Zone (2016)](https://smashingmagazine.com/2016/09/the-thumb-zone-designing-for-mobile-users); secondary summary via search results
- **NN/g on bottom sheets (Laubheimer, June 2023):** modal sheets use a scrim and need resolution first, while nonmodal sheets let the user keep working in the background. Expandable sheets start nonmodal and turn modal when expanded. Best practices: support Back to dismiss, include a visible Close button (don't rely on the grab handle or a swipe), don't stack sheets, keep the interaction short. Don't use them for long reading, for page-to-page flows, or for always-needed tools. "The common claim that sheets improve reachability is largely incorrect, because the middle of the screen is usually the easiest area to tap." — [NN/g: Bottom Sheets](https://www.nngroup.com/articles/bottom-sheet/)
- Material's supporting-pane guidance puts secondary content "below the main content or inside a bottom sheet" on compact, and side by side on medium and expanded. — [Android Developers: Canonical layouts](https://developer.android.com/develop/ui/compose/layouts/adaptive/canonical-layouts)
- Apple HIG (macOS) advises against controls at the bottom of a window, which argues for top or side placement on desktop. — [Apple HIG: Layout](https://developer.apple.com/design/human-interface-guidelines/layout)

### Inferences
- **Phone problem page:** a sticky bottom bar holding A–E answer chips (or the input field) plus Submit/Next. It stays visible, works in any grip, and avoids corner-only targets. Make each chip about 48px or larger (10 mm is about 38 CSS px at a typical 96 css-px/inch nominal, so 44–48px leaves margin). Keep Submit away from the extreme bottom corner, and keep at least 8px between Submit and Skip/Next so mis-taps don't count.
- **Hints:** on compact, a nonmodal or expandable bottom sheet that leaves the problem visible (the user has to refer back to it), with a Close button and Back support. On expanded and up, a side panel in the supporting pane, not a dialog.
- **Problem-bank filters:** on compact, a full-screen modal or tall sheet with a sticky "Show N results" button (filter sessions are multi-step, so a short sheet isn't enough). On expanded and up, a persistent left filter panel that updates results live.
- **Confirmations** ("Submit test? 3 unanswered") should be a centered modal dialog at every size. That is a blocking decision, which fits NN/g's modal criterion.
- On desktop and laptop, put the primary action in the header or at the end of the content, or as a sticky footer inside the answer-sheet pane, not pinned to the bottom edge of a very tall window.

### Gaps
- I found no rigorous, recent (2023–2026) quantitative study on thumb reach for 6.7"+ phones or foldables. Hoober's data dates from 2013 to 2017.
- I did not retrieve NN/g's own article on mobile navigation/bottom tab bars, or the Smashing one-handed design article (2020), for direct quotes.

## 3. On-screen keyboard handling (visual viewport, interactive-widget, inputmode/enterkeyhint, iOS Safari)

### Takeaway
By default, Chrome on Android (since v108) and iOS Safari shrink only the *visual* viewport when the keyboard opens, so `position: fixed; bottom: 0` bars end up under the keyboard or misplaced. On Chromium, `<meta name="viewport" content="..., interactive-widget=resizes-content">` restores layout resizing. iOS Safari does not support `interactive-widget` as of late 2026, and iOS 26 has `visualViewport` bugs, so a `visualViewport` resize listener is still needed there. Use `inputmode` and `enterkeyhint` (Baseline widely available since Nov 2021) to get the right keypad and the right Enter label.

### Cited Findings
- `interactive-widget` values: `resizes-visual` (only the visual viewport shrinks), `resizes-content` (visual and layout viewports shrink; the old Chrome Android behavior), `overlays-content` (nothing resizes; the keyboard overlays). Since Chrome 108, Android's default is `resizes-visual`, to match iOS Safari. Firefox on Android resizes both viewports. The key "is supported only in Chrome 108 and later" and doesn't apply to Chrome on iOS (WebKit). — [Chrome for Developers: Prepare for viewport resize behavior changes](https://developer.chrome.com/blog/viewport-resize-behavior)
- WebKit bug 259770 (2023) asks for this property and notes that on iOS "the keyboard simply overlays the webpage with no option for opt-out." A newsletter says the flag appears in Safari Technology Preview feature flags, but I found no evidence it has shipped in Safari. — [WebKit Bugzilla 259770](https://bugs.webkit.org/show_bug.cgi?id=259770); [Modern Web Weekly #61](https://modernwebweekly.substack.com/p/modern-web-weekly-61?open=false)
- **iOS 26 regression:** developers report that `visualViewport.offsetTop` does not reset to 0 after the keyboard closes. This affects all iOS browsers (Safari, Chrome, Firefox, Edge), was filed as FB19889436, and reportedly comes back in iOS 27 beta. A separate WebKit bug (300523, Oct 2025) reports Safari on Dynamic Island iPhones miscalculating the top offset and pushing content under the Dynamic Island, and `viewport-fit` doesn't fix it. — [Apple Developer Forums thread 800125](https://developer.apple.com/forums/thread/800125); [WebKit Bugzilla 300523](https://bugs.webkit.org/show_bug.cgi?id=300523)
- The common workaround is to listen for `visualViewport` `resize`/`scroll` events and reposition fixed elements in JS. — [iifx.dev: Debugging iOS 26 fixed positioning post-keyboard (Nov 2025)](https://iifx.dev/en/articles/460201403/debugging-ios-26-how-to-correct-fixed-positioning-post-keyboard-interaction)
- **VirtualKeyboard API (Chromium):** `navigator.virtualKeyboard.overlaysContent = true` opts out of resizing. CSS `env(keyboard-inset-top|right|bottom|left|width|height)` exposes the keyboard geometry, and a `geometrychange` event fires on show and hide. MDN's example reserves a grid row: `grid-template: "messages" 1fr "input" auto "keyboard" env(keyboard-inset-height, 0px)`. `virtualkeyboardpolicy="manual"` applies to contenteditable. Experimental, limited availability, secure contexts only. — [MDN: VirtualKeyboard API](https://developer.mozilla.org/en-US/docs/Web/API/VirtualKeyboard_API)
- `enterkeyhint` values: `enter`, `done`, `go`, `next`, `previous`, `search`, `send`. It changes only the Enter key's label. `inputmode` picks the keyboard type, and the UA may infer the Enter label from `inputmode`/`type`/`pattern`. Baseline widely available since November 2021. Example: `<input type="text" inputmode="numeric" enterkeyhint="go">`. — [MDN: enterkeyhint](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/enterkeyhint)

### Inferences
- **AIME-style numeric answers (000–999):** use `<input type="text" inputmode="numeric" pattern="[0-9]*" enterkeyhint="done|next" autocomplete="off">`. Use `type="text"`, not `type="number"`, so you avoid spinners and scroll-wheel changes. For AMC A–E answers, use buttons, which don't need a keyboard at all.
- **Keeping the field and Submit visible:**
  1. Add `interactive-widget=resizes-content` to the viewport meta so that on Chromium Android the layout viewport shrinks and a bottom bar laid out with `dvh`/flex sits above the keyboard.
  2. On iOS, place the answer bar from `visualViewport.height + visualViewport.offsetTop`, or don't make it `position: fixed` while the field is focused. Let it scroll in the flow and call `scrollIntoView({block: 'nearest'})` on focus.
  3. Put Submit next to the input in the same row so that whatever keeps the input visible keeps Submit visible too.
  4. Make the Enter key submit (form `submit` handler), so the user never has to reach for the on-page button.
- Test the keyboard and close sequence on iOS 26 specifically, because of the offsetTop bug.

### Gaps
- I did not confirm whether Safari 26.x has shipped `interactive-widget` behind a default-on flag. The evidence points to no.
- I did not verify Firefox Android support for `interactive-widget` or VirtualKeyboard. The MDN compatibility tables did not render.
- I did not fetch the MDN `dvh/svh/lvh` page. Dynamic viewport units are Baseline in all engines (2022–2023) **[not fetched this session]**.

## 4. Container queries vs media queries, fluid type, max content width, multi-column

### Takeaway
In 2026, use media queries (or JS window size classes) for app-shell decisions: navigation style and pane count. Use container queries for components that live in panes of different widths, such as a problem card shown full width, in a list-detail preview, or in a split-screen window. Size container queries have been Baseline since 2023, and style queries for custom properties became Baseline newly available in May 2026 when Firefox 151 shipped them. Scroll-state queries are still Chromium-only. Cap reading width at about 50–75 characters.

### Cited Findings
- Container style queries for custom properties (`@container style(--x: y)`) became Baseline newly available in May 2026 with Firefox 151 (Chrome/Edge 111, Safari 18 earlier). — [web.dev: New to the web platform in May 2026](https://web.dev/blog/web-platform-05-2026); [Mozilla bug 1795622](https://bugzilla.mozilla.org/show_bug.cgi?id=1795622)
- A third-party guide claims Firefox 128+ / April 2026 for style queries, which conflicts with web.dev. Trust web.dev. — [utilitymint guide](https://utilitymint.pages.dev/blog/css-container-queries-view-transitions-2026-complete-guide)
- Safari 26.4 shipped name-only `@container` queries (March 2026). — [web.dev: New to the web platform in March 2026](https://web.dev/blog/web-platform-03-2026)
- Container scroll-state queries (e.g. "stuck" sticky headers): limited availability, Chrome/Edge 133+, Firefox not supported through at least v156, no Safari data found. — [web-features explorer: container scroll-state queries](https://web-platform-dx.github.io/web-features-explorer/features/container-scroll-state-queries); [caniuse](https://caniuse.com/wf-container-scroll-state-queries)
- Interop 2026 includes work on making style queries consistent. — [WebKit: Announcing Interop 2026](https://webkit.org/?p=17818)
- Baymard: the optimal body text line length is 50–75 characters (Emil Ruder: 50–60; up to 75 acceptable). — [Baymard: Line length readability](https://baymard.com/blog/line-length-readability)
- Some argue the evidence for an "optimal" line length is mixed, with studies recommending anywhere from about 40 to 100+ characters. This is forum commentary, not research. — [Hacker News discussion](https://news.ycombinator.com/item?id=5193835)
- Apple's system readable-content guides "restrict the width of text for optimal readability" (no number given). — [Apple HIG: Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
- Fluent's "reflow" technique: go from one column to two as width grows. — [Fluent 2: Layout](https://fluent2.microsoft.design/layout)
- Size container queries (`@container (inline-size > …)`, `cqi` units) have been Baseline since Feb 2023 (Chrome 105, Safari 16, Firefox 110) **[not fetched this session]**. `clamp()` has been Baseline since 2020 **[not fetched this session]**.

### Inferences
- **Problem text:** `max-inline-size: 65ch` (roughly 600–720px at 16–18px) for prose. Diagrams and the answer region can be wider. On a 1920px+ window, never stretch the problem to full width; put the answer sheet, timer or hint pane beside it instead.
- **Fluid type:** body text `font-size: clamp(1rem, 0.95rem + 0.25vw, 1.125rem)`. Headings scale more. Keep `rem` in the formula so browser zoom still works (WCAG 1.4.4). KaTeX/MathJax output inherits `em`, so math scales with the text.
- **Component example:** `.problem-card { container-type: inline-size }`. At `@container (inline-size > 560px)`, put answer choices in one row of 5. Below that, use a 2–3 column grid or a vertical list. The same card then works on a phone, in a split-screen half and in a desktop preview pane.
- **Shell:** `@media (width >= 840px)` toggles two-pane, and `@media (width >= 1200px)` adds a persistent third region or widens the gutters.
- **Wide desktop (≥1600):** cap the overall app at about 1440–1600px centered, or show three panes (filters | list | preview) in the bank, rather than letting lines stretch.

### Gaps
- I found no authoritative 2026 survey of how many production teams use container queries versus media queries. Statements about "2026 practice" are inferred from feature availability.
- I did not fetch a web.dev or Smashing article on `clamp()` fluid-type formulas (e.g. Utopia). The numbers above are illustrative.

## 5. Touch target sizes, pointer/hover media queries, stylus

### Takeaway
The legal or compliance floor is WCAG 2.2 SC 2.5.8 (AA): 24×24 CSS px, or enough spacing that a 24px circle around each target doesn't overlap another. Design to 44–48px for primary controls (WCAG 2.5.5 enhanced 44px; Apple default 44pt; Material 48dp; Hoober 8–10 mm). Use `pointer`/`any-pointer`/`hover` media queries to tighten density for mouse or trackpad and enlarge for touch. Never hide essential functions behind hover.

### Cited Findings
- **WCAG 2.2 SC 2.5.8 Target Size (Minimum), Level AA:** pointer targets at least 24×24 CSS px. Undersized targets pass if a 24px-diameter circle centered on each one doesn't intersect another target or another target's circle. Exceptions: Equivalent (another conforming control does the same thing), Inline (in a sentence or sized by line-height), User agent control (unmodified), Essential. The page encourages 2.5.5 Target Size (Enhanced), 44×44 CSS px, for important controls. — [W3C: Understanding SC 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
- **Apple HIG accessibility:** iOS/iPadOS default control size 44×44pt, minimum 28×28pt. visionOS default 60×60pt, minimum 28×28pt. About 12pt padding around bezeled elements. This came via mirrors of the HIG page (unpkg/glama.ai copies), not the live page. — [apple-hig-mcp mirror of HIG Accessibility](https://unpkg.com/apple-hig-mcp@1.1.3/content/accessibility.md)
- Many third-party sources present 44pt as Apple's "minimum", which blurs the HIG's default/minimum distinction. — [uxcel: minimum tap target size](https://app.uxcel.com/courses/mobile-design/ios-app-design-712/minimum-tap-target-size-8996)
- Hoober: 8 mm minimum, 10 mm preferred. Accuracy runs 7 mm center to 12 mm corners, so targets near corners need more size and spacing. — [UXmatters (Hoober, 2017)](https://www.uxmatters.com/mt/archives/2017/07/design-for-fingers-touch-and-people-part-3.php); [Hoober slides](https://www.slideshare.net/slideshow/fingers-thumbs-people-15-minute-version/45839635)
- Material/Android: touch targets at least 48×48dp **[not fetched this session; widely documented at developer.android.com/guide/topics/ui/accessibility and m3.material.io]**.
- Media queries `pointer: coarse|fine|none`, `any-pointer`, `hover: hover|none`, `any-hover` are Baseline widely available. `pointer` reports the *primary* device, while `any-pointer` reports whether *any* such device exists (e.g. an iPad with a Magic Keyboard trackpad) **[not fetched this session; MDN @media/pointer]**. Pointer Events expose `pointerType` "pen" and `pressure` for stylus **[not fetched this session; MDN PointerEvent]**.

### Inferences
- Answer bubbles A–E and the 25 answer-sheet cells should be at least 44×44px, with 8px gaps under `(pointer: coarse)`. They can shrink to 32–36px with `(pointer: fine)` and still pass 2.5.8 with spacing.
- Don't branch on `hover: none` alone for tablets with trackpads. Use `any-pointer: fine` to add hover affordances (tooltips, row-hover previews in the bank), but keep every action reachable by tap and keyboard.
- **Stylus (Apple Pencil, S Pen, Surface Pen):** for a scratchpad, use a `<canvas>` with `touch-action: none` and handle `pointerType === 'pen'` separately from `'touch'` (palm rejection: ignore touch while a pen is active). Elsewhere, the pen behaves like a precise pointer, so the standard target sizes are fine.
- **Hardware keyboard on a tablet or laptop:** add shortcuts (A–E or 1–5 to pick, Enter to submit, ←/→ or J/K for previous/next problem) with visible focus rings. Don't assume a keyboard from `pointer: fine` alone.

### Gaps
- I did not verify Apple's 44pt/28pt figures on the live developer.apple.com accessibility page (it renders client-side). I used mirrors.
- I found no source on recommended stylus target sizes specific to the web.

## 6. PWA standalone mode, safe areas, Window Controls Overlay, foldables (Viewport Segments)

### Takeaway
Installed PWAs need `viewport-fit=cover` plus `env(safe-area-inset-*)` padding (notches, home indicator, Dynamic Island) and `display-mode` media queries to add in-app back and navigation controls in standalone mode. Desktop Chromium PWAs can use Window Controls Overlay to put the app's header into the title bar. Foldable support via the Viewport Segments API shipped in Chrome/Edge 138 (June 2025) and is still Chromium-only, with no Firefox or Safari support. Treat it as progressive enhancement over the ordinary width breakpoints.

### Cited Findings
- **Viewport Segments API:** available from Chrome 138 and Edge 138 (post dated June 9, 2025; highlighted in "New in Chrome 138", June 24, 2025). Segments are created when a fold or hinge divides the viewport. When the device isn't folded, `segments` returns a single segment covering the whole viewport. The JS attribute moved to the new `window.viewport` object (from `window.visualViewport`). — [Chrome for Developers: Viewport Segments API shipped](https://developer.chrome.com/blog/viewport-segments-api-shipped); [New in Chrome 138](https://developer.chrome.com/blog/new-in-chrome-138)
- **Viewport Segments API surface:** CSS media features `horizontal-viewport-segments` and `vertical-viewport-segments`, `env(viewport-segment-width …)` and related edge/size env vars, and JS `window.viewport.segments` (an array of DOMRects). Experimental, not Baseline. MDN advises testing on real foldables because devtools emulation is limited. — [MDN: Viewport Segments API](https://developer.mozilla.org/en-US/docs/Web/API/Viewport_segments_API)
- web-features lists Chrome, Chrome Android and Edge as supporting it since June 2025. Firefox and Safari: not supported. — [web-features explorer: viewport-segments](https://web-platform-dx.github.io/web-features-explorer/features/viewport-segments)
- Device Posture API (folded vs continuous) is listed by MDN as a related, separate API. I did not confirm its status. — [MDN: Viewport Segments API](https://developer.mozilla.org/en-US/docs/Web/API/Viewport_segments_API)
- **Window Controls Overlay:** opt in with manifest `"display_override": ["window-controls-overlay"]`. Desktop installed PWAs only. CSS `env(titlebar-area-x|y|width|height)`, JS `navigator.windowControlsOverlay` with a `geometrychange` event. Experimental, limited availability. — [MDN: Window Controls Overlay API](https://developer.mozilla.org/en-US/docs/Web/API/Window_Controls_Overlay_API)
- On Dynamic Island iPhones, a WebKit bug (300523) shows the visual viewport pushing content under the island after keyboard use, and `viewport-fit` doesn't fix it. — [WebKit Bugzilla 300523](https://bugs.webkit.org/show_bug.cgi?id=300523)
- Android: foldables in portrait unfolded are usually *medium* width, and in landscape unfolded at least *expanded*. — [Android Developers: Use window size classes](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes)
- `env(safe-area-inset-top|right|bottom|left)` requires `viewport-fit=cover`. The `@media (display-mode: standalone | fullscreen | minimal-ui | browser | window-controls-overlay)` media feature is Baseline for standalone/fullscreen/minimal-ui/browser **[not fetched this session; MDN env() and display-mode]**.

### Inferences
- **Sticky answer bar:** `padding-bottom: max(12px, env(safe-area-inset-bottom))`. Header: `padding-top: env(safe-area-inset-top)`. Landscape phones also need left and right insets.
- **`@media (display-mode: standalone)`:** show an in-app Back control and a "copy link" affordance, since standalone mode has no browser back button or URL bar. Hide "Install app" prompts.
- **Foldable (book posture, `horizontal-viewport-segments: 2`):** problem in the left segment, answer sheet or hints in the right, with the gap set to the hinge width via `env(viewport-segment-*)`. Never put text or a target across the fold. Without the API (Firefox/Safari, or Samsung Internet if it lacks it), the 600/840 breakpoints still give a sensible one- or two-pane result.
- **Desktop installed PWA:** with WCO, put the timer and problem navigation in the title-bar area. This takes back about 30–40px of vertical space on laptops, which helps long problems with diagrams.

### Gaps
- I did not verify Samsung Internet support for Viewport Segments (it is Chromium-based, but versions lag).
- I did not verify Device Posture API shipping status in 2026.
- I did not fetch iOS-specific PWA limitations (e.g. `display_override`/WCO not applicable on iOS; standalone safe-area behavior on iPadOS 26 windowing).
