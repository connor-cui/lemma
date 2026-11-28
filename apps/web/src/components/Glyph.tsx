// TYPO-04: the UI marks (✓ ✕ ← →) as inline line icons. The self-hosted Plex subset has none of these
// characters, so as text they fell back to Segoe UI Symbol, SF or Roboto at a different weight on every
// platform. One stroke, drawn in the text colour, sized to the text. Always decorative: the words or a
// visually hidden label next to it carry the meaning. CSS badges use the same shapes from /glyph/*.svg.
const PATHS = {
  check: 'M3 8.5 6.5 12 13 4.5',
  cross: 'M4 4l8 8M12 4l-8 8',
  left: 'M13.5 8h-11M7 3.5 2.5 8 7 12.5',
  right: 'M2.5 8h11M9 3.5 13.5 8 9 12.5',
} as const;

export type GlyphName = keyof typeof PATHS;

export default function Glyph({ name }: { name: GlyphName }) {
  return (
    <svg class={`glyph glyph-${name}`} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} />
    </svg>
  );
}

/** The mark for a graded result: right, wrong, or a dash for blank. */
export function ResultMark({ ok }: { ok: boolean | null | undefined }) {
  return ok === true ? <Glyph name="check" /> : ok === false ? <Glyph name="cross" /> : <>–</>;
}
