// START values for the render pipeline's size and layout limits (§13.1, §6.5; CONTRACTS round-A
// fix contract). Change them here only; every check and the build read them from this module.

/** §13.1 formula cap: UTF-8 bytes of one math span's TeX body (START) [R1-42]. Larger spans fail C01. */
export const MAX_FORMULA_BYTES = 8 * 1024;

/**
 * §13.1 problem cap: UTF-8 bytes of a problem's processed source summed over every text field
 * (statement, choices, hints, solution) (START) [R1-42]. Larger problems fail C01.
 */
export const MAX_PROBLEM_BYTES = 64 * 1024;

/**
 * Diagram plate chrome: 8 px padding + 1 px border on each side = 18 CSS px (CONTRACTS round-A rule 3).
 * Mirrored by a comment in the plate CSS (apps/web); the web e2e asserts the rendered image width.
 */
export const PLATE_CHROME_PX = 18;

/** Phone column width used by C19 (§6.5 rule 3). */
export const PHONE_COLUMN_PX = 343;

/**
 * Column a choice figure gets on the phone layout (layout spec §2: figure choices in a 2-up grid).
 * Measured on the built site at the 343 px column: the image renders 140 px wide, i.e. a 158 px column
 * minus PLATE_CHROME_PX. C19 checks choice-role diagrams against this, statement diagrams against
 * PHONE_COLUMN_PX. If the figure-choice grid CSS changes, re-measure (e2e/plate.spec asserts the width).
 */
export const PHONE_CHOICE_COLUMN_PX = 158;

/** Diagrams render at most this many times their natural width (§6.5 rule 2). */
export const MAX_UPSCALE = 2;

/** C19 minimum rendered label size in CSS px (§6.5 rule 3). */
export const C19_MIN_PX = 11;

/** NCAM "brief" alt text ceiling (characters); longer alt text should move into long_desc (C14 warns). */
export const ALT_MAX_CHARS = 250;

/**
 * Spacing guard (C13, REN-A-05). KaTeX's maxSize caps only positive sizes, so negative kerns and
 * raise offsets are bounded here: any spacing dimension above MAX_SPACING_EM in magnitude, or a
 * negative one beyond -MAX_NEGATIVE_SPACING_EM, fails C13.
 */
export const MAX_SPACING_EM = 10;
export const MAX_NEGATIVE_SPACING_EM = 2;

/**
 * Render-output and nesting caps (§13.1 "finite limits"; REN-B-08, REN-B-14). The source caps above
 * do not bound render time or output size: deep nesting is superlinear. Checked by renderMath, so a
 * breach fails C01 deterministically instead of overflowing the stack on some machines.
 *  - MAX_NESTING_DEPTH: groups `{…}`, `\left…\right` and `\begin…\end` nested in one span (START).
 *  - MAX_FORMULA_HTML_BYTES: UTF-8 bytes of one span's rendered HTML+MathML (START).
 *  - MAX_PROBLEM_HTML_BYTES: rendered HTML summed over every field of a problem (START).
 */
export const MAX_NESTING_DEPTH = 64;
export const MAX_FORMULA_HTML_BYTES = 128 * 1024;
export const MAX_PROBLEM_HTML_BYTES = 256 * 1024;
