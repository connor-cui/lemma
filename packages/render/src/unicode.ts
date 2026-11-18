// Characters that make what a student sees differ from what the source, the checks and the solution
// see (REN-B-01). They are refused in every text field, alt text, long description and SVG label,
// whether typed directly or written as a numeric entity (callers scan entity-decoded text).
//
// Refused:
//  - every format character (General_Category Cf): the bidi controls U+202A–202E and U+2066–2069,
//    U+200B–200F (ZWSP, ZWNJ, ZWJ, LRM, RLM), U+2060–2064, U+FEFF, U+00AD (soft hyphen), U+061C,
//    the tag characters, …;
//  - other invisible or default-ignorable code points that are not Cf: U+034F, U+115F, U+1160,
//    U+3164, U+FFA0, variation selectors (U+FE00–FE0F, U+E0100–E01EF);
//  - controls (Cc) other than tab, line feed and carriage return; line and paragraph separators;
//  - spaces (Zs) other than U+0020 and U+00A0 (NBSP is allowed explicitly);
//  - digit and letter look-alikes: decimal digits outside ASCII (Nd), the full-width ASCII forms
//    U+FF01–FF5E and the mathematical alphanumeric symbols U+1D400–1D7FF. Authors type ASCII, or
//    use TeX for styled letters.

const REFUSED =
  /[\p{Cf}\u{115F}\u{1160}\u{3164}\u{FFA0}\u{2028}\u{2029}\u{FF01}-\u{FF5E}\u{1D400}-\u{1D7FF}]|\u{34F}|\p{Variation_Selector}|[^\P{Cc}\t\n\r]|[^\P{Zs} \u{A0}]|[^\P{Nd}0-9]/gu;

export interface RefusedChar {
  /** `U+202E` */
  cp: string;
  index: number;
}

/** Every refused character in `s`, in order. */
export function refusedChars(s: string): RefusedChar[] {
  const out: RefusedChar[] = [];
  for (const m of s.matchAll(REFUSED)) {
    const cp = m[0].codePointAt(0) ?? 0;
    out.push({ cp: `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`, index: m.index ?? 0 });
  }
  return out;
}

/** Characters stripped before comparing text (C10): format characters and other invisibles. */
const INVISIBLE = /[\p{Cf}\u{115F}\u{1160}\u{3164}\u{FFA0}]|\u{34F}|\p{Variation_Selector}|[^\P{Cc}\t\n\r]/gu;

/**
 * Text as a reader perceives it, for comparisons (C10, REN-B-02): NFKC (full-width and
 * mathematical-alphanumeric digits become ASCII, ligatures split), invisible characters removed,
 * the minus sign U+2212 written as `-`, and every Unicode space as U+0020.
 */
export function perceivedText(s: string): string {
  return s
    .normalize('NFKC')
    .replace(INVISIBLE, '')
    .replace(/\u{2212}/gu, '-')
    .replace(/\p{Zs}/gu, ' ');
}
