// Typography bake-off (blueprint §9.6, §18.3 "Also delivered"): screenshots of real built statements in
// typeface, size and measure variants, at desktop and phone widths, light and dark.
// Usage (after the site build): npx tsx tools/scripts/bakeoff.ts
// Serves apps/web/dist/client through Playwright request interception (no server), strips the CSP
// <meta> so a variant <style> can be injected (design screenshots only; the shipped CSP is unchanged).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { chromium } from '@playwright/test';

const root = join(import.meta.dirname, '..', '..');
const dist = join(root, 'apps', 'web', 'dist', 'client');
const out = join(root, 'docs', 'design', 'bakeoff');
mkdirSync(out, { recursive: true });

const ORIGIN = 'http://bakeoff.test';
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};

interface Variant {
  id: string;
  label: string;
  css: string;
}
const SERIF_SYSTEM = 'Charter, "Bitstream Charter", Cambria, Georgia, serif';
const VARIANTS: Variant[] = [
  { id: 'A-spec', label: 'Spec: Source Serif 4, 19/30 desktop · 18/28 phone, KaTeX 1.1em, 68ch', css: '' },
  {
    id: 'B-system-serif',
    label: 'System serif fallback (Charter/Cambria/Georgia), same sizes',
    css: `.statement{font-family:${SERIF_SYSTEM} !important}`,
  },
  {
    id: 'C-plex-sans',
    label: 'IBM Plex Sans for statements (UI face), same sizes',
    css: `.statement{font-family:"IBM Plex Sans",system-ui,sans-serif !important}`,
  },
  {
    id: 'D-katex-default',
    label: 'Source Serif 4 with KaTeX default 1.21em',
    css: '.katex{font-size:1.21em !important}',
  },
  {
    id: 'E-smaller',
    label: 'Source Serif 4 at 17/26 everywhere',
    css: '.statement{font-size:17px !important;line-height:26px !important}',
  },
  { id: 'F-measure-60', label: 'Measure 60ch', css: '.statement{max-width:60ch !important}' },
  { id: 'G-measure-75', label: 'Measure 75ch', css: '.statement{max-width:75ch !important}' },
];
const PAGES = ['/p/o-0001', '/p/o-0003'];
const VIEWPORTS = [
  { id: 'desktop', width: 1280, height: 800 },
  { id: 'phone', width: 375, height: 812 },
];
const SCHEMES = ['light', 'dark'] as const;

const browser = await chromium.launch();
const rows: string[] = [];
for (const vp of VIEWPORTS) {
  for (const scheme of SCHEMES) {
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      colorScheme: scheme,
      deviceScaleFactor: 2,
    });
    await ctx.route(`${ORIGIN}/**`, async (route) => {
      const url = new URL(route.request().url());
      let p = decodeURIComponent(url.pathname);
      if (p.endsWith('/')) p += 'index';
      let file = join(dist, p);
      if (!extname(file) && existsSync(`${file}.html`)) file = `${file}.html`;
      if (!existsSync(file)) return route.fulfill({ status: 404, body: 'not found' });
      let body: Buffer | string = readFileSync(file);
      const type = TYPES[extname(file)] ?? 'application/octet-stream';
      if (type.startsWith('text/html'))
        body = body.toString('utf8').replace(/<meta http-equiv="content-security-policy"[^>]*>/i, '');
      return route.fulfill({ status: 200, body, headers: { 'content-type': type } });
    });
    const page = await ctx.newPage();
    for (const path of PAGES) {
      for (const v of VARIANTS) {
        // Dark mode only for the spec variant: the face comparison is the same in both schemes.
        if (scheme === 'dark' && v.id !== 'A-spec') continue;
        await page.goto(`${ORIGIN}${path}`, { waitUntil: 'networkidle' });
        if (v.css) await page.addStyleTag({ content: v.css });
        await page.evaluate(() => document.fonts.ready);
        const el = page.locator('.statement').first();
        const name = `${path.split('/').pop()}_${vp.id}_${scheme}_${v.id}.png`;
        await el.screenshot({ path: join(out, name) });
        const m = await el.evaluate((n) => {
          const cs = getComputedStyle(n);
          const ch = document.createElement('span');
          ch.textContent = '0';
          n.appendChild(ch);
          const chW = ch.getBoundingClientRect().width;
          ch.remove();
          const font = cs.fontFamily.split(',')[0]?.replace(/"/g, '').trim() ?? '';
          const used = document.fonts.check(`${cs.fontSize} "${font}"`);
          return {
            font,
            used,
            size: cs.fontSize,
            lh: cs.lineHeight,
            widthCh: Math.round(n.getBoundingClientRect().width / chW),
          };
        });
        rows.push(
          `| ${path} | ${vp.id} | ${scheme} | ${v.id} | ${m.font}${m.used ? '' : ' (not loaded)'} | ${m.size}/${m.lh} | ${m.widthCh} | ![](${name}) |`,
        );
      }
    }
    await ctx.close();
  }
}
await browser.close();

const md = [
  '# Typography bake-off (M1)',
  '',
  'Generated by `npx tsx tools/scripts/bakeoff.ts` from the built site (`apps/web/dist/client`).',
  'Screenshots are the `.statement` element only, at device scale 2. Width is in `0` characters of the statement face.',
  '',
  '## Variants',
  '',
  ...VARIANTS.map((v) => `- **${v.id}**: ${v.label}`),
  '',
  '## Results',
  '',
  '| Page | Viewport | Scheme | Variant | Face | Size/leading | Width (ch) | Screenshot |',
  '|---|---|---|---|---|---|---|---|',
  ...rows,
  '',
].join('\n');
writeFileSync(join(out, 'index.md'), md);
console.log(`bake-off: ${rows.length} screenshots → ${out}`);
