// pnpm check:content — runs the R1 checks on CONTENT_DIR, writes build/check-report.json and exits
// 1 on any fail (warnings are listed; the publish gate decides whether they were acknowledged).

import { loadContent } from './content';
import { contentDir, posixRel, REPO_ROOT } from './paths';
import { c20Notice, checkAll, loadErrorRows, printRows, summarize, toRows, writeReport } from './report';

export function checkContent(dir = contentDir()): {
  rows: ReturnType<typeof toRows>;
  failed: boolean;
  c20: string | null;
} {
  const content = loadContent(dir);
  const rows = [
    ...loadErrorRows(content.errors),
    ...toRows(checkAll([...content.exams, ...content.problems, ...content.contest]).values()),
  ];
  const withDiagrams = [...content.problems, ...content.contest]
    .filter((p) => p.diagrams.length > 0)
    .map((p) => p.id);
  return { rows, failed: rows.some((r) => r.result === 'fail'), c20: c20Notice(rows, withDiagrams) };
}

const isMain = process.argv[1] && /check\.ts$/.test(process.argv[1].replace(/\\/g, '/'));
if (isMain) {
  const dir = contentDir();
  const { rows, failed, c20 } = checkContent(dir);
  const file = writeReport(rows);
  const s = summarize(rows);
  const records = new Set(rows.map((r) => r.record)).size;
  console.log(`check:content  CONTENT_DIR=${posixRel(REPO_ROOT, dir)}  records=${records}`);
  printRows(rows);
  if (c20) console.log(`  NOTE ${c20}`);
  console.log(`${s.pass} pass, ${s.warn} warn, ${s.fail} fail  →  ${posixRel(REPO_ROOT, file)}`);
  process.exitCode = failed ? 1 : 0;
}
