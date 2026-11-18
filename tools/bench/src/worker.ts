// AT-M1-14 CPU benchmark (§18.2 `pnpm bench:worker`, §11.2). Runs in Node (V8, the engine workerd uses)
// and reports p50/p99 per call:
//   1. /api/grade with 30 items: the real handler (Request → origin check → JSON → zod → grade → Response).
//   2. Full-path stub: decode a 20 KB user_state + score 7k candidates + sign a serve token (HMAC-SHA256).
// START targets: grade p99 < 2 ms; full path p99 < 5 ms. Exit code 1 if a target is missed.
import { performance } from 'node:perf_hooks';
import { pCorrect, softmaxPickTopK } from '@trainer/core';
import { handleGrade } from '../../../apps/web/src/lib/grade';
import { EXAMS, KEYS } from '../../../apps/web/src/lib/keys.generated';
import { decodeProbs, encodeProbs, type ProbRecord } from '../../../packages/local/src/blobs';

const ORIGIN = 'https://trainer.test';

function quantiles(xs: number[]) {
  const s = [...xs].sort((a, b) => a - b);
  const q = (p: number) => s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0;
  return { p50: q(0.5), p99: q(0.99), max: s[s.length - 1] ?? 0 };
}

async function time(n: number, warm: number, fn: () => Promise<unknown> | unknown) {
  for (let i = 0; i < warm; i++) await fn();
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const t0 = performance.now();
    await fn();
    out.push(performance.now() - t0);
  }
  return quantiles(out);
}

// ---------------------------------------------------------------- 1. grade --
const ids = Object.keys(KEYS);
const items = Array.from({ length: 30 }, (_, i) => {
  const id = ids[i % ids.length] as string;
  const key = KEYS[id];
  const response =
    i % 5 === 4 ? null : key?.format === 'mc5' ? 'ABCDE'[i % 5] : String((i * 37) % 1000).padStart(3, '0');
  return { problem_id: id, response };
});
const gradeBody = JSON.stringify({ reveal: false, items });
const gradeCall = async () => {
  const req = new Request(`${ORIGIN}/api/grade`, {
    method: 'POST',
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json' },
    body: gradeBody,
  });
  const res = await handleGrade(req, KEYS, EXAMS);
  if (res.status !== 200) throw new Error(`grade returned ${res.status}`);
  return res.text();
};

// ------------------------------------------------------------ 2. full path --
// A 20 KB user_state: 4,000 sparse 5-byte problem records (§12.2), little-endian.
const probs: ProbRecord[] = Array.from({ length: 4000 }, (_, i) => ({
  idx: i * 2,
  flags: i % 256,
  last_seen_day: 2000 + (i % 300),
}));
const blob = encodeProbs(probs);
// 7k candidate items: logit difficulty and format.
const candidates = Array.from({ length: 7000 }, (_, i) => ({
  idx: i,
  b: -3 + ((i * 7919) % 7000) / 1000,
  format: (i % 3 === 0 ? 'int_0_999' : 'mc5') as 'mc5' | 'int_0_999',
}));
const hmacKey = await crypto.subtle.importKey(
  'raw',
  new TextEncoder().encode('bench-only-key-not-a-secret-0123456789abcdef'),
  { name: 'HMAC', hash: 'SHA-256' },
  false,
  ['sign'],
);
let served = 0;
const fullPath = async () => {
  const records = decodeProbs(blob);
  const seen = new Set<number>();
  for (const r of records) if (r.flags & 1) seen.add(r.idx);
  const theta = 0.4;
  const scores = new Array<number>(candidates.length);
  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i] as (typeof candidates)[number];
    const p = pCorrect(theta, c.b, c.format);
    // Target P ≈ 0.6 with a penalty for recently seen items (a stand-in for §8.5.2 scoring).
    scores[i] = -Math.abs(p - 0.6) * 8 - (seen.has(c.idx) ? 3 : 0);
  }
  // Core's one-pass top-50 selection (§8.5.2), then the seeded softmax pick.
  const pick = softmaxPickTopK(scores, 0x5eed + served++, 50);
  const chosen = pick.index;
  const payload = `k1|u_bench|s_bench|o-${chosen}|${served}|core|0.6|${pick.p.toFixed(6)}|${Date.now()}|${Date.now() + 86_400_000}`;
  const sig = await crypto.subtle.sign('HMAC', hmacKey, new TextEncoder().encode(payload));
  return sig.byteLength;
};

const g = await time(20_000, 2_000, gradeCall);
const f = await time(3_000, 300, fullPath);
const fmt = (x: number) => `${x.toFixed(3)} ms`;
const lines = [
  `AT-M1-14 CPU benchmark (Node ${process.version}, ${process.platform}/${process.arch})`,
  `  /api/grade, 30 items:        p50 ${fmt(g.p50)}  p99 ${fmt(g.p99)}  max ${fmt(g.max)}  (target p99 < 2 ms)`,
  `  full-path stub (20 KB state, ${blob.byteLength} B blob, 7k candidates, HMAC token):`,
  `                               p50 ${fmt(f.p50)}  p99 ${fmt(f.p99)}  max ${fmt(f.max)}  (target p99 < 5 ms)`,
];
console.log(lines.join('\n'));
const ok = g.p99 < 2 && f.p99 < 5;
console.log(ok ? 'PASS' : 'FAIL');
if (!ok) process.exitCode = 1;
