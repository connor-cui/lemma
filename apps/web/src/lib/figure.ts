// Zoom-view sizing for diagram plates (§6.5, §9.4.5; DIA-A-09, DIA-B-02). Pure, so it is unit-tested
// and runs in DiagramPlate's inline script.

/** The smallest label size a zoomed figure must reach, in CSS px (C19's legibility target). */
export const ZOOM_LABEL_TARGET_PX = 11;

/**
 * Width of the zoomed image in CSS px: the largest of
 * - twice the natural width (the round-A rule),
 * - 1.5 × the width it already has on the page, so the zoom always enlarges, even for a figure that is
 *   already shown at 2× inline (DIA-B-02),
 * - the width at which the smallest label reaches 11 px, when the label size is known.
 */
export function zoomWidth(natural: number, inline: number, labelPxNatural: number | null = null): number {
  const byLabel =
    labelPxNatural !== null && labelPxNatural > 0
      ? Math.ceil((ZOOM_LABEL_TARGET_PX / labelPxNatural) * natural)
      : 0;
  return Math.max(2 * natural, Math.ceil(1.5 * inline), byLabel);
}

/** "1.5×", "2×", "2.7×": the zoom factor against the page, one decimal, no trailing ".0". */
export function zoomFactorText(zoomed: number, inline: number): string {
  if (inline <= 0) return '2×';
  const f = Math.round((zoomed / inline) * 10) / 10;
  return `${Number.isInteger(f) ? f.toFixed(0) : f.toFixed(1)}×`;
}

/** The zoom bar's sentence, from the real factor; mentions scrolling only when there is more to see. */
export function zoomBarText(zoomed: number, inline: number, scrolls: boolean): string {
  const base = `Shown at ${zoomFactorText(zoomed, inline)} the size on the page.`;
  return scrolls ? `${base} Scroll or drag to see all of it.` : base;
}
