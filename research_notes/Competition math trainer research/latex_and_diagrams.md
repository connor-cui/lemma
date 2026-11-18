# LaTeX and Diagrams: Extraction, Storage, Rendering and Verification for a Competition-Math Problem Site

Research date: 2026-11-17. Scope: math rendering engine choice, AoPS/Asymptote diagram handling, diagram metadata and alt text, fidelity risks and verification, security, normalization, automated checks, and answer formats. Version numbers come from the npm registry and GitHub release pages as fetched on this date.

Method note: the live AoPS wiki (artofproblemsolving.com/wiki) returned HTTP 403 with a Cloudflare "Just a moment..." bot challenge to both WebFetch and curl. I did not try to get past the challenge. Instead I inspected Internet Archive (Wayback Machine) snapshots of two AoPS wiki problem pages captured 2025-11-05. Any production importer should use an approved route (permission, a data dump, or manual export), not scraping through bot protection.

---

## Q1. Which math-rendering approach: KaTeX vs MathJax 4 vs native MathML vs Temml?

### Takeaway
All four are viable and actively maintained in 2026. For a static or SSR competition-math site, the strongest default is **KaTeX, pre-rendered at build or import time with `output: "htmlAndMathml"`**. That gives pixel-consistent visual HTML plus hidden MathML that screen readers can use, and KaTeX covers essentially every command AMC/AIME problems use. **Temml (MathML-only)** is a lighter alternative now that every major engine ships MathML. **MathJax 4** is the choice if you want the richest built-in accessibility (speech, explorer, Braille) and automatic line breaking, at a much larger size.

### Cited Findings

**Maintenance / latest releases (as of 2026-11-17)**
- KaTeX latest is v0.19.1 (2026-10-23). v0.19.0 (2026-10-01) was a breaking change: missing character metrics are now reported through `strict` with code `symbolNotInFont`, and a strict callback that returns `undefined`/`null` now warns, so callers must return `false` or `"ignore"` to suppress warnings. v0.18.10 added a fallback to a browser math font before Times New Roman. — [KaTeX releases](https://github.com/KaTeX/KaTeX/releases); dates confirmed via [npm registry: katex](https://registry.npmjs.org/katex)
- MathJax latest is 4.1.3 (2026-07-03). Earlier releases: 4.1.2 (2026-05-03), 4.1.1 (2026-02-19), 4.1.0 (2025-12-16). 4.0.0 was the major release. — [npm registry: mathjax](https://registry.npmjs.org/mathjax); [MathJax releases](https://github.com/mathjax/MathJax/releases)
- MathJax 4 features: line breaking for inline and display equations; speech generation moved to a web worker "for better performance"; 11 new fonts with a new default `mathjax-newcm` (New Computer Modern); ES6 modules alongside CommonJS; IE11 dropped; packages moved to npm scopes (`@mathjax/src` replaces `mathjax-full`). 4.1.3 fixed infinite loops and slow speech on large expressions. 4.1.2 corrected `\large`/`\tiny` sizes and added a `fontsizev3` package to keep the old sizes. — [MathJax releases](https://github.com/mathjax/MathJax/releases)
- Temml latest is v0.14.0 (2026-10-08, with a breaking fix to the `\prescript` argument order). v0.13.5 (2026-08-28) fixed prototype pollution in symbols, macros and settings. v0.12.01 (2025-11) fixed `\boxed` in Firefox and made the `wrap` option default to `none` (breaking). v0.13.01 made unsupported function names throw or render in red, depending on `throwOnError`. — [Temml releases](https://github.com/ronkok/Temml/releases); [npm registry: temml](https://registry.npmjs.org/temml)
- Temml describes itself as "A TeX-to-MathML conversion library in JavaScript", with no dependencies. It "Works in browser or server-side with Node.js", lets you use any math font (Latin Modern, Asana, STIX Two, Libertinus, Noto Sans), and is tested against the Mozilla, Wikipedia, mhchem and LaTeXML suites. — [temml.org](https://temml.org/)

**Package sizes (npm unpacked size, which includes fonts, source and all builds; this is NOT the shipped gzip bundle)**
- katex 0.19.1: ~4.0 MB; temml 0.14.0: ~2.2 MB; mathjax 4.1.3: ~20.0 MB; dompurify 3.4.18: ~1.6 MB. — [npm registry](https://registry.npmjs.org/katex) (queried `/<pkg>/latest` `dist.unpackedSize`)

**Native MathML / browser support**
- MathML Core shipped enabled by default in Chrome 109 stable (January 2023), the result of Igalia's "MathML in Chromium" project. — [Igalia: MathML in Chromium project is completed](https://mathml.igalia.com/news/2023/01/10/mathml-in-chromium-project-is-completed/); [Igalia press release](https://igalia.com/2023/01/10/Igalia-Brings-MathML-Back-to-Chromium.html)
- caniuse: Chrome and Edge support MathML from 109 (97–108 had it behind a flag; Chrome 24 had briefly supported it before it was removed). Firefox has supported it since version 2, and Safari fully since 10. Global usage is about 96.13%. — [caniuse: MathML](https://caniuse.com/mathml)

**KaTeX command coverage for AMC/AIME notation** — [KaTeX supported functions](https://katex.org/docs/supported)
- Supported: `\binom`, `\dbinom`, `\overline`, `\angle`, `\triangle`, `\measuredangle`, `\text` (nested `$…$` inside `\text` switches back to math), `\textbf`, `array` (no `\cline`/`\multicolumn`), `cases`/`dcases`, `\pmod`, `\bmod`, `\dfrac`, `\boxed`, `align`/`align*`/`gather` (auto-render puts these in display mode), `aligned` (works without display mode), `\tag`, `\underset`/`\overset`, `\cancel`, `\degree`/`\textdegree`, `\circ`, `\parallel`, `\perp`, `\cong`, `\sim`, `\qquad`, `\phantom`, `\newcommand`, `\def` (does not persist between expressions; `\gdef` does unless disabled), and `\$` / `\text{\textdollar}`.
- Not listed on that page: `\fbox`, `eqnarray`, and arc accents (`\overarc`, `\arc`, `\overparen`). Minor-arc notation such as $\overarc{AB}$ will need a macro (for example mapping to `\overset{\frown}{AB}`) or a fallback.
- `\href`, `\includegraphics` and `\htmlClass` exist but are disabled by default and need `trust` (the `\html*` commands also need `strict` loosened).

**KaTeX output modes**
- `output` defaults to `htmlAndMathml`, which emits HTML for visuals plus MathML for accessibility. `html` and `mathml` are the other choices. — [KaTeX options](https://katex.org/docs/options)

**MathJax 4 accessibility**
- The Speech Rule Engine adds semantic structure to MathML and produces speech text. The interactive explorer lets readers step through sub-expressions by keyboard, with highlighting and magnification. Speech defaults to ClearSpeak, with MathSpeak available, in English, French, German, Hindi, Spanish and Korean. Braille output comes in Nemeth and 8-dot "Euro Braille". — [MathJax accessibility extensions](https://docs.mathjax.org/en/latest/basic/a11y-extensions.html)
- NCAM/DIAGRAM guidance says MathML is the preferred format for equations because it is unambiguous and a MathML reader can voice it in the user's preferred style. — [GBH NCAM: Specific Guidelines – Mathematics](https://www.wgbh.org/ncam-resources/2026-08-21/specific-guidelines-mathematics)

### Inferences
- **Recommendation:** pre-render math to static HTML at import or build time (Node), so the browser downloads no math JS and pages never reflow. KaTeX `renderToString` with `output: "htmlAndMathml"` is the most mature option: fast, deterministic, consistent across Chrome, Firefox and Safari, with MathML for assistive tech. The client then needs only `katex.min.css` and the fonts.
- **Temml** is a strong lighter-weight alternative because it emits pure MathML, and MathML Core now ships in every engine (about 96% coverage). The trade-off is that look depends on the browser's MathML layout and the math font you load, so cross-browser pixel consistency is lower than KaTeX's HTML/CSS. Temml's 2025–2026 releases still fix engine-specific issues (WebKit `\colorbox`, Firefox `\boxed`, Chromium radical spacing), which suggests MathML rendering differences remain.
- **MathJax 4** is the best choice if built-in speech, explorer and Braille are product requirements, or if long display equations (olympiad solutions) need automatic line breaking. It is about 5x larger on disk, and MathJax SSR in Node is possible, but I did not verify the v4 SSR API details (see Gaps).
- A practical hybrid is to store LaTeX as the source of truth, render KaTeX HTML+MathML for display, and offer an optional on-demand "accessible math" mode that loads MathJax's explorer. Because the source is stored, the engine can be swapped later without re-importing.
- Native MathML authored by hand is not realistic as a source format. Use it only as generated output, from Temml or from KaTeX's `mathml` output.
- Pin exact versions. KaTeX 0.19.0 and Temml 0.14.0 / 0.12.01 all contained breaking changes, and a snapshot visual regression test should gate upgrades (see Q7).

### Gaps
- I did not find authoritative gzipped bundle sizes for current KaTeX, Temml or MathJax 4 builds. The npm unpacked sizes above overstate what ships.
- I did not fetch MathJax 4 Node/SSR documentation, so whether v4's speech and explorer work on pre-rendered SSR output without client JS is unverified.
- I did not fetch Temml's supported-functions list, so per-command coverage of `\boxed`, `\pmod`, `align` and others in Temml was not checked item by item (the release notes confirm `\boxed` and `\dfrac` exist).
- No benchmark numbers on render speed were collected. Speed claims are qualitative.

---

## Q2. How does AoPS deliver math and diagrams, and how can [asy] be rendered locally? Other diagram sources?

### Takeaway
On the AoPS wiki, every inline formula, display formula and `[asy]` diagram is a server-rendered **PNG** on `latex.artofproblemsolving.com`, and the `alt` attribute holds the **full original source** (LaTeX with delimiters, or the whole `[asy]...[/asy]` code). The filename is the **SHA-1 of the exact source string**, which I confirmed for two inline formulas. That makes original-source recovery and checksum-based provenance possible. Asymptote (LGPL-3, current CTAN version 3.16) can re-render that code locally to SVG through dvisvgm, and it runs in "safe" mode (no system calls) by default.

### Cited Findings
- In Wayback snapshots of AoPS wiki problem pages (captured 2025-11-05), math appears as `<img class="latex">` (inline) or `<img class="latexcenter">` (display), with `src` like `https://latex.artofproblemsolving.com/8/c/3/8c3a2d2224f7d163b46d702132425d47828bf538.png`, explicit `width`/`height`, inline `style="vertical-align: -4px"`, and `alt` set to the LaTeX source including delimiters (for example `alt="$\triangle ABC$"`). One page had 47 `latex` and 10 `latexcenter` images. — [Wayback snapshot of AoPS wiki 2019 AMC 10A Problem 13](https://web.archive.org/web/20251105125927/https://artofproblemsolving.com/wiki/index.php/2019_AMC_10A_Problems/Problem_13)
- `[asy]` diagrams are delivered the same way: a `latexcenter` PNG whose `alt` begins `[asy] unitsize(40);draw((-1,0)--(1,0)--...` and holds the full Asymptote code. All 29 latex-host images on a second sampled page were `.png`, with no SVG. — [same snapshot](https://web.archive.org/web/20251105125927/https://artofproblemsolving.com/wiki/index.php/2019_AMC_10A_Problems/Problem_13); [Wayback snapshot of 2022 AMC 10A Problem 2](https://web.archive.org/web/2025/https://artofproblemsolving.com/wiki/index.php/2022_AMC_10A_Problems/Problem_2)
- Own verification: `sha1("$\triangle ABC$") = 8c3a2d2224f7d163b46d702132425d47828bf538` and `sha1("$BC = AC$") = 3849af2d7dde50da77f45db200b3185b0759d130`. Both match the image filenames exactly. The directory path is the first three hex characters (`/8/c/3/`). Hashing without the `$` delimiters does not match. — computed locally against the [Wayback snapshot](https://web.archive.org/web/20251105125927/https://artofproblemsolving.com/wiki/index.php/2019_AMC_10A_Problems/Problem_13)
- The live AoPS wiki currently serves a Cloudflare bot challenge (HTTP 403) to non-browser clients. — observed directly on 2026-11-17 at [AoPS wiki](https://artofproblemsolving.com/wiki/index.php/2019_AMC_10A_Problems/Problem_13)
- Asymptote: current CTAN version 3.16, licensed LGPL-3, maintained by John Bowman and Andy Hammerlindl. — [CTAN: asymptote](https://ctan.org/pkg/asymptote). Asymptote calls itself "a powerful descriptive vector graphics language for mathematical/technical drawing, with LaTeX typesetting of labels". — [asymptote.sourceforge.io](https://asymptote.sourceforge.io/)
- Asymptote SVG output: "To produce SVG output, you will need `dvisvgm` (version 3.2.1 or later)". The default `dvisvgmOptions` is `--optimize`. `-svgemulation` (default true) emulates unimplemented SVG shading. The default TeX engine is `latex` (choices include pdflatex, xelatex, lualatex, context, none), and the default output format with the latex engine is EPS. `-f`/`-outformat` converts output to a given format, and `-o` sets the output prefix. — [Asymptote Options](https://asymptote.sourceforge.io/doc/Options.html)
- Asymptote safety: `-safe` ("Disable system call") defaults to true, and only `-nosafe` enables shell calls. `-globalwrite` ("Allow write to other directory") defaults to false. — [Asymptote Options](https://asymptote.sourceforge.io/doc/Options.html)

### Inferences
- **Extraction from AoPS-style HTML:** take the `alt` of each `img.latex`/`img.latexcenter` as the source. HTML-unescape it (for example `&quot;` becomes `"`), then recompute `sha1(alt)` and compare with the filename hash. A match proves the recovered source is byte-identical to what AoPS rendered, which is a strong provenance check. A mismatch flags whitespace or entity damage. I verified this only on inline LaTeX samples; `[asy]` alts should be tested the same way before relying on it.
- **Keep both** the original AoPS PNG (as the "original asset" of record) and a locally re-rendered SVG from the same `[asy]` code. The PNG is what users and solvers have historically seen.
- **Local Asymptote rendering:** run `asy -f svg` with a pinned Asymptote version, a pinned TeX Live and a pinned dvisvgm (3.2.1 or later), inside a container with no network, CPU and time limits, `-safe` left on, and no `-globalwrite`. Labels are typeset by LaTeX, so font choice (Computer Modern by default) and dvisvgm's font embedding or path conversion determine whether the SVG matches the PNG. Record the toolchain versions in diagram metadata for reproducibility.
- AoPS `[asy]` code often relies on AoPS's own preamble or modules (for example `olympiad`, `cse5`, `import geometry`) and on `unitsize`/`size` defaults. Some snippets will not compile unchanged locally. Track compile failures per diagram and keep the PNG as the fallback.
- **Other diagram sources:** (a) images embedded in official contest PDFs. Extract the embedded raster or vector objects at native resolution rather than screenshotting, and record page number and bounding box. (b) TikZ in community LaTeX. Compile with pdflatex/lualatex, then convert with dvisvgm or pdf-to-SVG. (c) scanned older contests, which are raster only. Never "upscale" by redrawing without review (see Q4).

### Gaps
- I could not see AoPS's own Asymptote preamble or version, or whether `latex.artofproblemsolving.com` can serve SVG. Only PNG was observed.
- I did not confirm that the SHA-1 rule holds for `[asy]` blocks or display `\[...\]` math. It was verified only for two inline `$...$` samples.
- Licensing and permission terms for AoPS wiki content and MAA problems were not researched here. Another researcher likely covers this. Attribution fields are still included in Q3's metadata.
- I did not find documentation on Asymptote font embedding in SVG (whether dvisvgm emits paths or embedded fonts by default).

---

## Q3. What metadata should a stored diagram carry, and what is best practice for alt text on math diagrams?

### Takeaway
Treat each diagram as a first-class, versioned asset linked to a problem by an explicit relationship record, and never rely only on position in the text. Store the original asset untouched, plus its source code (asy/TikZ) and checksums, any derived vector, and alt text written to DIAGRAM Center/NCAM guidance. That means a brief, data-focused, linear (left-to-right, bulleted) description of what the figure shows, which does not explain the concept or repeat the caption.

### Cited Findings
- NCAM/DIAGRAM Center math guidelines for geometry: keep descriptions "brief and specific" with short data-focused sentences, order them linearly (usually left to right) with bullets or line breaks, don't repeat the caption, name labeled points by letter and key measurements by label, and spell out abbreviated units so screen readers say them correctly. Describe what the diagram shows, not the concept behind it. — [GBH NCAM: Specific Guidelines – Mathematics](https://www.wgbh.org/ncam-resources/2026-08-21/specific-guidelines-mathematics)
- The DIAGRAM Center guidelines (co-developed with NCAM) have a general section (style, language, formatting and layout) and specific sections that include relational diagrams, graphs and mathematics. An NWEA assessment guide built on that approach notes that describers may assume the reader knows common shapes (triangle, hexagon). — [NCAM Image Description Guidelines](https://www.wgbh.org/ncam-resources/2026-08-19/image-description-guidelines); [NWEA Image Description Guidelines for Assessments (PDF)](https://opentextbc.ca/accessibilitytoolkit/wp-content/uploads/sites/94/2018/06/Image-Description-Guidelines-for-Assessments_IDGA_NWEA1.pdf)
- Equations are best given as MathML rather than prose. — [GBH NCAM: Specific Guidelines – Mathematics](https://www.wgbh.org/ncam-resources/2026-08-21/specific-guidelines-mathematics)
- The NCAM mathematics page does not address "not drawn to scale" notices or whether a description should include values needed to solve versus giving away answers. — [GBH NCAM: Specific Guidelines – Mathematics](https://www.wgbh.org/ncam-resources/2026-08-21/specific-guidelines-mathematics)

### Inferences
- **Suggested metadata schema (per diagram asset):**
  - `diagram_id` (stable UUID). Relationship table `problem_diagram(problem_id, diagram_id, role ∈ {statement, choice_A..E, solution_n}, order, anchor_token)`, where `anchor_token` is a placeholder such as `{{diagram:1}}` in the stored problem text so placement is explicit.
  - `source_kind` (asy | tikz | pdf_embedded | scan | aops_png | other), `source_code` (verbatim asy/TikZ text), `source_sha1` / `source_sha256` (for AoPS-derived items, record the AoPS filename hash and whether it matched).
  - `original_asset` (URI plus `sha256`, MIME type, pixel width/height, DPI if known, `retrieved_at`, `retrieved_from` URL or PDF page and bounding box). This record is immutable.
  - `derived_assets[]` (e.g., SVG from local asy): `sha256`, MIME, viewBox/intrinsic size, `toolchain` (Asymptote, TeX Live, dvisvgm versions and flags), `derived_from` (original or source code), `method` (compiled | traced | redrawn).
  - `attribution` / `license` / `permission_status` (free text plus enum), `copyright_holder` (e.g., MAA for official contests).
  - `alt_text` (short), `long_description` (structured, bulleted), `alt_author`, `alt_reviewed_by`, and an `alt_gives_away_answer` flag.
  - `not_to_scale` (bool), with the evidence: the official "not drawn to scale" wording if present.
  - `validation_status` (unreviewed | auto_pass | auto_fail | human_approved | rejected), `validation_checks` (JSON of check results such as visual diff score and label match), `reviewed_by`, `reviewed_at`.
- **Alt text for competition problems:** describe only what the figure gives: labeled points, which segments and angles are marked, given lengths and measures, tick or parallel marks, right-angle marks. Never state derived facts the solver should find. Write labels and measures in the alt as plain text or MathML-friendly LaTeX. If the original says the figure is not to scale, say so first in the alt. Keep a short `alt` and put details in a linked long description (for example via `aria-describedby`).
- Because the AoPS `alt` today holds raw asy code, it is not a usable description. Human-written descriptions are needed.

### Gaps
- I did not fetch the primary DIAGRAM Center (diagramcenter.org) or Benetech pages directly. The findings come from GBH/NCAM-hosted guideline pages and an NWEA PDF built on them.
- W3C WAI complex-image tutorial guidance (long descriptions, `aria-describedby`/`figure` patterns) was not fetched. The long-description suggestion above is an inference.
- I found no authoritative standard for metadata fields specific to math diagrams. The schema above is a design proposal.

---

## Q4. Fidelity risks (vectorizing or redrawing, AI replacements, not-to-scale) and how to verify equivalence

### Takeaway
The only safe derived diagram is one **compiled from the same source code** (asy/TikZ) or **extracted losslessly** from the original file. Tracing, redrawing or AI regeneration can silently change geometry, labels or tick marks. Contest diagrams can also be deliberately not to scale, so "correcting" them changes the problem. Verify every derived diagram with layered checks: source checksum, rasterized visual diff, label-set OCR comparison, and human sign-off.

### Cited Findings
- AoPS image filenames equal `sha1(source)`, so a derived rendering can be tied back to a cryptographic hash of the exact source that produced the original PNG. — own computation against the [Wayback snapshot](https://web.archive.org/web/20251105125927/https://artofproblemsolving.com/wiki/index.php/2019_AMC_10A_Problems/Problem_13)
- Asymptote's `-svgemulation` (default true) "Emulate[s] unimplemented SVG shading". SVG output therefore isn't always a 1:1 equivalent of EPS/PDF output for shaded figures. — [Asymptote Options](https://asymptote.sourceforge.io/doc/Options.html)
- NCAM guidance says descriptions should report what the figure shows (points, lines, measurements). That supports comparing label sets between original and derived figures. — [GBH NCAM: Specific Guidelines – Mathematics](https://www.wgbh.org/ncam-resources/2026-08-21/specific-guidelines-mathematics)

### Inferences
- **Risk ranking:**
  1. AI-generated or redrawn replacements: highest risk, since they can hallucinate labels, move points, drop tick or right-angle marks, or "fix" a non-to-scale figure. Never auto-publish them. If used at all, mark `method=redrawn` and require human approval against the original side by side.
  2. Raster-to-vector tracing (potrace-style): distorts thin lines and label glyphs, merges nearby points, and loses dashed-line patterns.
  3. Recompiling asy locally with a different Asymptote, TeX or font version: usually faithful geometry, but label fonts, positions and `unitsize` scaling can differ, and some AoPS-specific modules may be missing.
  4. Lossless extraction or copying of the original file: safest.
- **Not-to-scale:** keep the original proportions exactly. Do not regenerate "to scale" versions, and propagate a `not_to_scale` flag into both rendered caption and alt text.
- **Verification stack for each derived asset:**
  - (a) Source checksum: `sha256(source_code)` is stored, and for AoPS the SHA-1 is matched to the original filename.
  - (b) Visual diff: rasterize the derived SVG at the original PNG's pixel size, align it, and compute SSIM or perceptual-hash distance and a pixel-difference heatmap. Set thresholds and send anything over them to review. Expect small anti-aliasing and font differences.
  - (c) Label OCR comparison: OCR the original PNG (for example Tesseract) and read `<text>` from the SVG, or OCR its rasterization, then compare the multisets of labels (A, B, C, 3, 60°, and so on). Any missing or extra label is a hard fail.
  - (d) Geometry spot-check, optional: for asy sources, parse labeled point coordinates from the code and check that projected label positions in the SVG match within tolerance.
  - (e) Human approval recorded in `validation_status`.
- The original asset should stay the default display until a derived SVG passes checks and is approved.

### Gaps
- I found no published SSIM or perceptual-hash thresholds validated for line-art math diagrams. Thresholds must be tuned empirically.
- I did not research OCR accuracy on small italic math labels. Tesseract may struggle with CM italic letters and degree symbols, so a dedicated math-OCR tool might be needed. Not verified.

---

## Q5. Security: sanitizing LaTeX, SVG, and Markdown

### Takeaway
Render LaTeX with KaTeX `trust: false` (the default), a finite `maxExpand`, a finite `maxSize`, and `throwOnError: true` at import time. Escape error messages. Sanitize any HTML or Markdown output with an up-to-date DOMPurify (3.4.x) and never modify markup after sanitizing. Serve SVG diagrams as `<img src>` from a separate path with `Content-Type: image/svg+xml` and a `script-src 'none'; sandbox` CSP, and never inline untrusted SVG.

### Cited Findings
- KaTeX `trust` defaults to `false`, which prevents commands "like `\includegraphics` that could enable adverse behavior". A function can allow specific commands or protocols, for example `trust: (ctx) => ['\\url','\\href'].includes(ctx.command)` or allowing only `http`/`https`/`_relative` protocols. Context fields include `command`, `url`, `protocol`, `class`, `id`, `style`, and `attributes`. — [KaTeX options](https://katex.org/docs/options)
- KaTeX `maxExpand` defaults to 1000 and guards against infinite macro loops. `maxSize` (default `Infinity`) caps user-specified sizes such as `\rule` in ems. `strict` defaults to `"warn"`. `globalGroup` (default false) controls whether `\def`/`\newcommand` leak into the shared `macros` object, and the `macros` object "will be modified" by in-document definitions. — [KaTeX options](https://katex.org/docs/options)
- KaTeX security page: output "should be safe from `<script>` or other code injection attacks", but sanitizing is still recommended with "a rather generous whitelist" that includes some SVG and MathML. Error messages may contain "unescaped LaTeX source code", so escape them before showing them to untrusted users. — [KaTeX security](https://katex.org/docs/security)
- DOMPurify latest is 3.4.18 (2026-11-14), released frequently (3.4.15–3.4.18 between September and November 2026). — [npm registry: dompurify](https://registry.npmjs.org/dompurify)
- DOMPurify: `USE_PROFILES` (`html`, `svg`, `svgFilters`, `mathMl`) restricts output and overrides `ALLOWED_TAGS`/`ALLOWED_ATTR`, so don't combine them. `FORBID_TAGS`/`FORBID_ATTR`/`ADD_TAGS`/`ADD_ATTR` adjust the lists. Modifying markup after sanitization can "void the effects of sanitization". `afterSanitize*` hooks aren't re-checked, so attacker-influenced values belong in `uponSanitize*` hooks. `sanitize()` is not re-entrant. On the server, use the latest jsdom (vectors in jsdom v19 were fixed in v20), and "happy-dom is not considered safe". `SAFE_FOR_TEMPLATES` is "not recommended for production usage". Setting `SAFE_FOR_XML: false` outside HTML-only use leads to XSS. Namespace confusion (SVG/MathML) is among the attack classes it defends against. — [DOMPurify README](https://github.com/cure53/DOMPurify)
- SVG referenced via `<img>` does not run scripts or load external resources. Risk comes from opening the SVG directly or embedding it via inline/`object`/`iframe`. A CSP that disables scripts or uses `sandbox` neutralizes directly opened SVGs. A FileBrowser advisory showed inline SVG served without CSP running JS via share links, fixed by adding `script-src 'none'`. OWASP ASVS 5.2.7 requires user-supplied SVG scriptable content to be sanitized, disabled or sandboxed. — [digi.ninja: SVG XSS in img with CSP](https://svg.digi.ninja/svg_in_img_with_csp.php); [digi.ninja blog: Protecting against XSS in SVG](https://digi.ninja/blog/svg_xss.php); [Mozilla Bug 1745643](https://bugzilla.mozilla.org/show_bug.cgi?id=1745643); [GHSA-mmpx-jh39-wrv6](https://mondoo.com/vulnerability-intelligence/vulnerability/GHSA-mmpx-jh39-wrv6); [OWASP ASVS 5.2.7](https://owasp-aasvs4.readthedocs.io/en/latest/5.2.7.html)
- Temml v0.13.5 fixed prototype pollution in symbols, macros and settings, which shows that math renderers' macro or settings objects are an attack surface. Keep them patched. — [Temml releases](https://github.com/ronkok/Temml/releases)
- Asymptote's `-safe` mode (default) disables system calls, and `-globalwrite` is off by default. — [Asymptote Options](https://asymptote.sourceforge.io/doc/Options.html)

### Inferences
- **KaTeX config for imported or user content:** `{ trust: false, strict: "error" or a callback that rejects htmlExtension, maxExpand: 1000 or lower, maxSize: ~10–20, throwOnError: true at import, false with escaped fallback at display, globalGroup: false, macros: a fresh frozen copy of a vetted site macro set per call }`. Cap input length per formula (for example a few KB) and per problem, and time-box rendering in a worker. These limits are design choices; KaTeX docs give no recommended input length.
- Pre-rendering at import time means untrusted LaTeX never runs in the user's browser. Only stored, sanitized HTML is served. Still run DOMPurify on the final HTML fragment with a profile that allows KaTeX's HTML/SVG/MathML. Test the allow-list against KaTeX output, since KaTeX emits some inline SVG (e.g., for `\sqrt`, stretchy arrows) and `style` attributes.
- **Markdown:** if problem or solution text is Markdown with embedded math, protect math spans first (tokenize `$…$`, `\[…\]` before the Markdown parser so `_`/`*` inside math aren't eaten), disable raw HTML in the Markdown parser, then run DOMPurify on the result. Escape `\$` currency correctly, since contest problems often contain dollar amounts.
- **Diagrams:** store user or imported SVGs, but serve them only via `<img>` (or CSS background) from a dedicated asset path or cookieless domain, with `Content-Type: image/svg+xml`, `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; sandbox`, and `X-Content-Type-Options: nosniff`. Optionally also DOMPurify them with `USE_PROFILES: {svg: true}` at import, and remove `foreignObject`, `script`, event attributes and external `href`s. For untrusted SVGs, rasterizing to PNG is the safest fallback.
- Run Asymptote and TeX compilation in an isolated container with no network, read-only filesystem except a temp dir, CPU and time and memory limits, and `-safe`. TeX itself can read files (`\input`), so the sandbox matters.
- Site-wide: a strict CSP (no inline script, nonce-based) and Trusted Types (DOMPurify `RETURN_TRUSTED_TYPE`) add defense in depth.

### Gaps
- I did not find a published, vetted DOMPurify allow-list for KaTeX output. It must be built and tested against KaTeX's actual output.
- I did not verify whether KaTeX's `\href` rejects `javascript:` URLs even with `trust: true`. Assume it must be blocked via the trust function's protocol check.
- I did not check for recent KaTeX CVEs or advisories (2024–2026).

---

## Q6. LaTeX normalization: what is safe, what changes meaning

### Takeaway
Always store the **verbatim original source** immutably and apply normalization only to a separate "processed" field, with a logged list of transforms. Safe transforms are mechanical and display-only: delimiter unification, whitespace trimming, mapping known AoPS-only macros to KaTeX equivalents, and entity unescaping verified by hash. Anything that restructures groups or arguments (removing braces, reordering, `\frac`↔`\dfrac` in contexts where style matters, rewriting `\text` content) can change meaning or layout and needs review.

### Cited Findings
- KaTeX treats `$…$` inside `\text{…}` as a switch back to math mode, so a bare `$` in text-mode content is a delimiter and must be escaped (`\$` or `\textdollar`). — [KaTeX supported functions](https://katex.org/docs/supported)
- `\def` definitions don't persist between expressions in KaTeX, but `\gdef`/`\xdef`/`\global\def` do unless disabled, and the `macros` object is mutated by in-document definitions. — [KaTeX supported functions](https://katex.org/docs/supported); [KaTeX options](https://katex.org/docs/options)
- AoPS sources are stored with their delimiters (`$…$`, `\[…\]`), and the image filename hash covers the delimited string. — own verification on the [Wayback snapshot](https://web.archive.org/web/20251105125927/https://artofproblemsolving.com/wiki/index.php/2019_AMC_10A_Problems/Problem_13)
- KaTeX lacks `eqnarray`, `\fbox` and arc accents, and its `array` lacks `\cline`/`\multicolumn`. Some imported LaTeX will need macro mapping or rewriting. — [KaTeX supported functions](https://katex.org/docs/supported)

### Inferences
- **Generally safe (auto-apply, log it):**
  - Normalize delimiters (`\(…\)`→`$…$`, `$$…$$`→`\[…\]`) while preserving inline/display mode.
  - Trim leading and trailing whitespace inside delimiters, and normalize CRLF to LF.
  - HTML-entity unescaping, verified by re-hashing for AoPS sources.
  - Map site macros via a vetted `macros` table (e.g., `\overarc{AB}`→`\overset{\frown}{AB}`, `\eqnarray`→`aligned` only with review). Keep the macro table versioned.
  - Unicode normalization (NFC) of text, and replacing look-alike Unicode (e.g., `−` U+2212 vs `-`) only inside text, not inside math.
- **Display-only but visible (allowed, flag it):** `\frac`→`\dfrac` or `\displaystyle` choices, `\left(`…`\right)` sizing, spacing commands (`\,`, `\quad`). These don't change mathematical meaning but change appearance from the original.
- **Risky (never auto-apply):** removing "redundant" braces (`x^{10}`→`x^10` changes the meaning to x¹·0; `\frac{1}{2}`→`\frac12` is safe only for single tokens), reordering terms, rewriting `\text{…}` contents, expanding user macros inline, changing `\cdot`/`\times`, stripping `\boxed` or answer choice markup, altering `\pmod` vs `\bmod` (different spacing and parentheses), and any AI-based "cleanup".
- **Round-trip guard:** after normalization, render both original (with compatibility macros) and processed with KaTeX and compare the MathML output, or a canonicalized MathML string. If they differ beyond whitespace or `mstyle`, flag the problem for review. This catches transforms that changed structure.

### Gaps
- I found no standard, published LaTeX-normalization spec for math-content pipelines. The rules above come from LaTeX semantics and KaTeX behavior, not from a cited standard.
- I did not inventory which non-KaTeX macros actually occur in AoPS AMC/AIME sources. A corpus scan (KaTeX parse with `throwOnError`) would produce the real list.

---

## Q7. Automated checks and an import-review UI

### Takeaway
Run every imported problem through a deterministic check suite. Parse every math span with KaTeX (`throwOnError: true`, `strict: "error"`), resolve every diagram anchor to an existing asset with a matching checksum, detect broken links and orphan diagrams, check answer-format validity, and scan for unsafe markup. Then present failures in a three-pane review UI (original source | processed source | rendered output, with original-vs-derived diagram diff) where a human approves or rejects.

### Cited Findings
- KaTeX `throwOnError: true` (default) throws a `ParseError` for invalid or unsupported LaTeX. With `false`, it renders the problem in `errorColor` (`#cc0000`). — [KaTeX options](https://katex.org/docs/options)
- From v0.19.0, KaTeX reports missing font metrics through `strict` with code `symbolNotInFont`, so a strict callback can turn "renders but missing glyph" into a detectable import warning. — [KaTeX releases](https://github.com/KaTeX/KaTeX/releases)
- Temml (since v0.13.01) also throws or renders red for unsupported function names, depending on `throwOnError`. — [Temml releases](https://github.com/ronkok/Temml/releases)
- KaTeX error messages may include unescaped LaTeX, so escape them in the review UI. — [KaTeX security](https://katex.org/docs/security)
- AoPS pages give `width`/`height` on each math or diagram `<img>`. Those dimensions can be recorded and later compared with the re-fetched asset. — [Wayback snapshot](https://web.archive.org/web/20251105125927/https://artofproblemsolving.com/wiki/index.php/2019_AMC_10A_Problems/Problem_13)

### Inferences
- **Check suite (each check produces pass/warn/fail stored in `validation_checks`):**
  1. *Math parse:* every math span parses under KaTeX with strict errors captured. Unknown macros are listed.
  2. *Delimiter balance:* even count of unescaped `$`, matched `\[`/`\]`, and matched `\begin`/`\end`. Flag `$` in prose that is likely currency.
  3. *Diagram references:* every `{{diagram:n}}` anchor resolves to a `problem_diagram` row, and every attached diagram is referenced (no orphans). Problems whose text says "shown", "figure", "diagram" or "pictured" but have zero diagrams → **fail** (this catches dropped diagrams, the top priority).
  4. *Asset integrity:* file exists, `sha256` matches the record, MIME sniff matches the extension, dimensions match the stored ones, and the URL returns HTTP 200 for any remote link (prefer self-hosting).
  5. *AoPS provenance:* `sha1(alt_source) == filename hash`.
  6. *Derived-diagram fidelity:* visual diff and label-OCR checks from Q4.
  7. *Unsafe markup:* the DOMPurify output differs from the input (anything stripped → flag), plus a regex scan for `javascript:`, `<script`, `on*=`, `foreignObject`, and `\href`/`\includegraphics`/`\html*` in LaTeX.
  8. *Answer format* (see Q8).
  9. *Alt text present* for every diagram, `not_to_scale` reviewed, `permission_status` set.
  10. *Renderer regression:* snapshot rendered HTML (or screenshots via a headless browser) for the whole corpus, and diff on every KaTeX/Temml/MathJax version bump.
- **Review UI layout:** for each problem, three columns: (1) original source verbatim, with the original image(s) at native size; (2) processed or normalized source, with a diff highlighting transforms; (3) final rendered output as users will see it, with the derived SVG. A diagram row shows original PNG | derived SVG | overlay or heatmap diff | OCR label sets. Controls: approve, reject, edit processed, choose "use original raster". Every decision is logged with reviewer and time. Only `human_approved` (or explicitly `auto_pass`-eligible) items publish.

### Gaps
- I did not research existing open-source import-review tools for math content. The UI above is a design proposal.
- Detecting "diagram implied but missing" by keywords is heuristic, and its precision or recall on AMC/AIME text is unmeasured.

---

## Q8. Answer-format handling: AMC multiple choice, AIME integers, olympiad proofs

### Takeaway
Store answers as structured data, not by scraping rendered text. AMC uses five lettered choices (A–E) whose content is often LaTeX and sometimes diagrams. AIME uses a single integer, conventionally entered as three digits 000–999. Olympiad problems are proofs with no single checkable answer. Each needs its own schema and validator.

### Cited Findings
- On the AoPS wiki, answer choices and the boxed answer are rendered as LaTeX images like any other math (`class="latex"`/`latexcenter"`, LaTeX in `alt`). So choices arrive as LaTeX strings (typically `\textbf{(A) }…\qquad\textbf{(B) }…`, with KaTeX supporting `\textbf`, `\qquad` and `\boxed`), not as structured fields. — [Wayback snapshot](https://web.archive.org/web/20251105125927/https://artofproblemsolving.com/wiki/index.php/2019_AMC_10A_Problems/Problem_13); [KaTeX supported functions](https://katex.org/docs/supported)

### Inferences
- **AMC schema:** `choices: [{label: "A", latex: "...", diagram_id?: ...}, … ×5]`, `answer: "A".."E"`. At import, split the single AoPS choices string on the `\textbf{(X)}` markers. Validate exactly 5 choices labeled A–E in order, each non-empty and KaTeX-parseable, with the answer letter among them. Keep the original combined string for provenance. Render choices as separate accessible radio items, not one image-like line, so screen readers get each choice. Some AMC choices are diagrams, so allow `diagram_id` per choice (the `role=choice_X` relationship in Q3).
- **AIME schema:** `answer_int` with 0 ≤ n ≤ 999. Accept input with or without leading zeros and store the integer. Validate integer type and range at import. This range is the well-known AIME convention but was not re-sourced in this research (see Gaps).
- **Olympiad schema:** `answer_type: proof`, optional `final_answer_latex` for "find all…" problems, and solutions as long-form LaTeX/Markdown with `align`/`aligned`, `cases`, and multi-paragraph text. This is where line breaking matters (favoring MathJax 4 or careful `aligned` use with KaTeX). No auto-grading; self-assessment or rubric.
- Strip or hide `\boxed{…}` answers and AoPS solution content from problem-statement views so the answer isn't leaked through alt text or MathML. Check MathML/alt output for leaked answer text as well.

### Gaps
- I did not fetch MAA's official AIME answer-format rules (000–999 integer) or AMC answer-sheet rules in this session. They should be confirmed from MAA documentation.
- I didn't verify how consistently AoPS formats choice strings across years. Parsing robustness must be tested on the full corpus.

---

## Q9. Recommended end-to-end pipeline (source → extraction → normalization → storage → rendering → verification)

### Takeaway
Use **LaTeX source as the canonical stored form, the original diagram asset as immutable ground truth, and pre-rendered KaTeX HTML+MathML plus sandboxed-served diagram images as output**. Every derived artifact is checksummed, linked to its source, and gated by automated checks plus human review.

### Cited Findings
- AoPS delivers all math and diagrams as SHA-1-named PNGs with source in `alt`, enabling verified source recovery. — own verification on the [Wayback snapshot](https://web.archive.org/web/20251105125927/https://artofproblemsolving.com/wiki/index.php/2019_AMC_10A_Problems/Problem_13)
- KaTeX supplies `htmlAndMathml` output, `throwOnError`, `strict`, `trust`, `maxExpand` and `maxSize` controls. — [KaTeX options](https://katex.org/docs/options)
- Asymptote compiles to SVG via dvisvgm ≥3.2.1 and defaults to safe mode. — [Asymptote Options](https://asymptote.sourceforge.io/doc/Options.html)
- DOMPurify profiles and caveats; SVG-as-`<img>` plus CSP for diagrams. — [DOMPurify README](https://github.com/cure53/DOMPurify); [digi.ninja](https://digi.ninja/blog/svg_xss.php); [OWASP ASVS 5.2.7](https://owasp-aasvs4.readthedocs.io/en/latest/5.2.7.html)
- Alt-text style from NCAM/DIAGRAM guidance. — [GBH NCAM: Specific Guidelines – Mathematics](https://www.wgbh.org/ncam-resources/2026-08-21/specific-guidelines-mathematics)

### Inferences
1. **Source:** permitted sources only (official PDFs or licensed data, AoPS content via an approved route; respect bot protection and terms). Record `retrieved_from` and `retrieved_at`.
2. **Extraction:** parse problem HTML into text segments, math spans (from `alt`, verified by SHA-1) and diagram references (asy code from `alt` plus the original PNG downloaded with sha256). For PDFs, extract text, math (manual LaTeX entry or OCR with review) and embedded images at native resolution with page and bbox. Insert explicit `{{diagram:n}}` anchors where each figure appeared, so the problem–diagram association is structural rather than positional.
3. **Normalization:** write to a `processed` field only. Apply the safe transform list (Q6) and log each one, then run the MathML round-trip guard.
4. **Storage:** `problems` (original_source immutable, processed_source, rendered_html cache with renderer and version, answer fields per Q8), `diagrams` (metadata per Q3), `problem_diagram` relationship, `assets` (content-addressed by sha256, immutable), `review_log`.
5. **Rendering:** at build or import time, KaTeX `renderToString` (`output: "htmlAndMathml"`, `trust: false`, finite `maxExpand`/`maxSize`), then DOMPurify (KaTeX-tuned allow-list) and store the result. Display diagrams via `<img>` with alt text and long descriptions, preferring the approved derived SVG and falling back to the original PNG, served from an asset path with `image/svg+xml`, `nosniff`, and a `default-src 'none'; sandbox` CSP. Optional: Temml or MathJax 4 for an accessibility-enhanced mode.
6. **Verification:** the automated suite (Q7), then the three-pane human review, then publish. Re-run the full suite on any renderer upgrade (pinned versions) and any asset change.

### Gaps
- Licensing and permission for redistributing AMC/AIME problems and AoPS diagrams was not researched here and must be settled before any import from AoPS.
- No end-to-end reference implementation was found to cite. The pipeline is a synthesis of the cited component behaviors.
