// pnpm content:import — saved AoPS Wiki pages (default) or the local Trivial data set
// (`--source trivial`) into CONTENT_DIR (default content/). See docs/m2/how-to-import.md.
//
//   pnpm content:import [--inbox content-inbox] [--out content] [--date YYYY-MM-DD] [--dry-run]
//   pnpm content:import --source trivial [--data content-inbox/trivial/public/data] [--out content] [--no-checks]

import { runImport } from './aops/import';
import { runTrivialImport } from './trivial/import';

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const common = {
  ...(arg('--out') ? { out: arg('--out') } : {}),
  ...(arg('--date') ? { date: arg('--date') } : {}),
  dryRun: process.argv.includes('--dry-run'),
};

if (arg('--source') === 'trivial') {
  const r = await runTrivialImport({
    ...common,
    ...(arg('--data') ? { data: arg('--data') } : {}),
    // The check pass is content:build's job (it updates this report); `--checks` runs it here too.
    skipChecks: !process.argv.includes('--checks'),
  });
  process.exitCode = r.tests.length > 0 ? 0 : 1;
} else {
  const r = await runImport({ ...common, ...(arg('--inbox') ? { inbox: arg('--inbox') } : {}) });
  const failed = r.pages.filter((p) => p.status === 'failed').length;
  process.exitCode = r.pages.length > 0 && failed === r.pages.length ? 1 : 0;
}
