// Zoom view for diagram plates. DiagramPlate's own script binds the plates present at load; this is the
// same behaviour by delegation, for a container whose content changes (the split exam's question panels,
// the shuffler's fetched problems). Vector figures: max(2W, 1.5 × inline, label rule) (DIA-B-02). Raster
// figures open at fit, with an "Actual size" toggle (MD-R01).
import { isRaster, rasterBarText, rasterZoomWidth, zoomBarText, zoomWidth } from './figure';

/** Plate chrome (2 × 8 px padding + 2 × 1 px border), as in DiagramPlate. */
const CHROME = 18;

export function sizeZoom(dlg: HTMLDialogElement): void {
  const img = dlg.querySelector<HTMLImageElement>('img[data-zoom-img]');
  const pan = dlg.querySelector<HTMLElement>('.zoom-plate');
  const text = dlg.querySelector<HTMLElement>('[data-zoom-text]');
  const toggle = dlg.querySelector<HTMLButtonElement>('[data-zoom-toggle]');
  if (!img || !pan) return;
  const natural = Number(img.dataset.natural);
  const inlineImg = document.querySelector<HTMLImageElement>(
    `[data-fig-inline="${dlg.dataset.fig ?? ''}"] img`,
  );
  const inline = inlineImg?.getBoundingClientRect().width || natural;
  const labelPx = img.dataset.labelPx ? Number(img.dataset.labelPx) : null;
  // The vector rule: max(2W, 1.5 × inline, the 11 px label width) (DIA-B-02).
  const grown = zoomWidth(natural, inline, labelPx);
  if (isRaster(img.getAttribute('src') ?? '')) {
    // MD-R01: a raster opens at fit (never past the vector rule), and one toggle shows it larger: at
    // 1× when the bitmap is bigger than the screen, else at the vector rule's size.
    const body = pan.parentElement ?? dlg;
    const cs = getComputedStyle(body);
    const availW = body.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - CHROME;
    const maxH = parseFloat(getComputedStyle(pan).maxHeight);
    const availH = (Number.isFinite(maxH) ? maxH : window.innerHeight - 120) - CHROME;
    const aspect =
      img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : img.width / (img.height || 1);
    const fit = Math.min(rasterZoomWidth(natural, aspect, availW, availH), grown);
    const larger = natural > fit + 1 ? natural : grown;
    const canGrow = larger > fit + 1;
    const actual = canGrow && dlg.dataset.actual === 'true';
    const w = actual ? larger : fit;
    img.style.width = `${w}px`;
    if (toggle) {
      toggle.hidden = !canGrow;
      toggle.textContent = actual ? 'Fit to screen' : larger === natural ? 'Actual size' : 'Enlarge';
      toggle.setAttribute('aria-pressed', actual ? 'true' : 'false');
    }
    const scrolls = pan.scrollWidth > pan.clientWidth + 1 || pan.scrollHeight > pan.clientHeight + 1;
    if (text)
      text.textContent = actual ? zoomBarText(w, inline, scrolls) : rasterBarText(false, scrolls, canGrow);
    pan.scrollLeft = 0;
    pan.scrollTop = 0;
    return;
  }
  if (toggle) toggle.hidden = true;
  const w = grown;
  img.style.width = `${w}px`;
  const scrolls = pan.scrollWidth > pan.clientWidth + 1 || pan.scrollHeight > pan.clientHeight + 1;
  if (text) text.textContent = zoomBarText(w, inline, scrolls);
  // Start centred, so a wide figure's middle (not its left edge) is in view (DIA-B-10).
  pan.scrollLeft = Math.max(0, (pan.scrollWidth - pan.clientWidth) / 2);
}

/** A click handler for a container: opens and closes the zoom dialogs of the plates inside it. */
export function onZoomClick(e: Event): void {
  // A container handler and the document handler can both see one click: the first one wins.
  if (e.defaultPrevented) return;
  const t = e.target as HTMLElement | null;
  const close = t?.closest<HTMLElement>('[data-zoom-close]');
  if (close) {
    e.preventDefault();
    close.closest('dialog')?.close();
    return;
  }
  const tog = t?.closest<HTMLElement>('[data-zoom-toggle]');
  if (tog) {
    e.preventDefault();
    const dlg = tog.closest('dialog');
    if (dlg) {
      dlg.dataset.actual = dlg.dataset.actual === 'true' ? 'false' : 'true';
      sizeZoom(dlg);
    }
    return;
  }
  const opener = t?.closest<HTMLElement>('[data-zoom-open]');
  if (!opener) return;
  const dlg = document.getElementById(opener.dataset.zoomOpen ?? '') as HTMLDialogElement | null;
  if (!dlg || dlg.open) return;
  e.preventDefault();
  const returnTo =
    opener instanceof HTMLButtonElement
      ? opener
      : (opener.closest('.plate-figure')?.querySelector<HTMLButtonElement>('button[data-zoom-open]') ?? null);
  dlg.addEventListener('close', () => returnTo?.focus(), { once: true });
  dlg.dataset.actual = 'false';
  dlg.showModal();
  sizeZoom(dlg);
  dlg.querySelector<HTMLButtonElement>('[data-zoom-close]')?.focus();
}
