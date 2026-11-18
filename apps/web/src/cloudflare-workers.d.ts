// The Workers runtime module the API routes read bindings from (Astro 7 + @astrojs/cloudflare 14
// removed `locals.runtime.env`). Only `env` is used, so a minimal declaration stands in for
// @cloudflare/workers-types, which is not a dependency.
declare module 'cloudflare:workers' {
  export const env: Record<string, unknown>;
}
