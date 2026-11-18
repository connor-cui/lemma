// A tiny test-only bundler: transpiles a TS entry and its relative imports with the TypeScript
// compiler and wraps them in a CommonJS-style registry, returning one script string for
// page.evaluate(). Used to run @trainer/core in every browser engine (AT-M1-13) without shipping a
// test page in the site.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import ts from 'typescript';

export function bundle(entry: string, globalName: string): string {
  const modules = new Map<string, string>();
  const visit = (file: string) => {
    if (modules.has(file)) return;
    const src = readFileSync(file, 'utf8');
    const out = ts.transpileModule(src, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        verbatimModuleSyntax: false,
      },
    }).outputText;
    modules.set(file, out);
    for (const m of src.matchAll(/from\s+'(\.[^']+)'/g)) {
      const spec = m[1] ?? '';
      visit(resolve(dirname(file), spec.endsWith('.ts') ? spec : `${spec}.ts`));
    }
  };
  visit(resolve(entry));
  const table = [...modules.entries()]
    .map(([file, code]) => `${JSON.stringify(file)}: function (module, exports, require) {\n${code}\n}`)
    .join(',\n');
  return `(() => {
  const defs = {${table}};
  const cache = {};
  const dirOf = (f) => f.slice(0, Math.max(f.lastIndexOf('/'), f.lastIndexOf('\\\\')));
  const join = (base, rel) => {
    const parts = (base.replace(/\\\\/g, '/') + '/' + rel).split('/');
    const out = [];
    for (const p of parts) { if (p === '..') out.pop(); else if (p !== '.') out.push(p); }
    return out.join('/');
  };
  const norm = (f) => f.replace(/\\\\/g, '/');
  const byNorm = {};
  for (const k of Object.keys(defs)) byNorm[norm(k)] = k;
  function load(file) {
    if (cache[file]) return cache[file].exports;
    const module = { exports: {} };
    cache[file] = module;
    defs[file](module, module.exports, (spec) => {
      const target = join(dirOf(file), spec.endsWith('.ts') ? spec : spec + '.ts');
      return load(byNorm[target]);
    });
    return module.exports;
  }
  globalThis[${JSON.stringify(globalName)}] = load(${JSON.stringify(resolve(entry))});
})();`;
}
