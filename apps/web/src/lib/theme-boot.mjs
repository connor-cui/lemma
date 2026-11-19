// The theme chosen in Settings (COL-12), applied before first paint: Base.astro inlines this exact text
// in <head> (after the two theme-color metas, so it can repaint the browser chrome too: RB-COL-03), and
// astro.config.mjs adds its SHA-256 to script-src, so the CSP stays hash-only.
export const THEME_BOOT =
  "try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark'){document.documentElement.dataset.theme=t;var c=t==='dark'?'#15161a':'#f6f5f2';document.querySelectorAll('meta[name=theme-color]').forEach(function(m){m.setAttribute('content',c)})}}catch(e){}";
