// The theme chosen in Settings (COL-12), applied before first paint: Base.astro inlines this exact text
// in <head> (after the two theme-color metas, so it can repaint the browser chrome too: RB-COL-03), and
// astro.config.mjs adds its SHA-256 to script-src, so the CSP stays hash-only.
export const LIGHT_PAPER = '#f1f5f3';
export const DARK_PAPER = '#0b100d';
export const THEME_BOOT =
  "var t='dark';try{t=localStorage.getItem('theme')||t}catch(e){}" +
  "if(t==='system'){delete document.documentElement.dataset.theme}else{document.documentElement.dataset.theme=t==='light'?'light':'dark';" +
  "var c=t==='light'?'" + LIGHT_PAPER + "':'" + DARK_PAPER + "';document.querySelectorAll('meta[name=theme-color]').forEach(function(m){m.content=c})}";
