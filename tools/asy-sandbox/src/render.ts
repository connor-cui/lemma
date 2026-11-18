// pnpm asy:render — Asymptote → SVG (§6.2 "Diagram build").
//
// What this script enforces itself, and what it does not:
//  - It detects `asy` and `dvisvgm`. When either is missing (the case on the M1 machine) it prints a
//    clear message and exits 0 without rendering: M1 fixture diagrams are hand-authored SVG.
//  - Isolation (no network, read-only filesystem, 2 CPU, 512 MB, pid limit) is NOT something a Node
//    process can impose on its children. It comes from the container in tools/asy-sandbox/Dockerfile,
//    run as documented there (`docker run --network none --read-only --tmpfs /tmp --memory 512m
//    --cpus 2 …`). Before compiling anything the script verifies, from inside, that it is in such a
//    container: no network interface except loopback, a read-only root mount, and cgroup limits at
//    or under 512 MB and 2 CPUs. If any of that is missing it refuses to run (exit 2) unless
//    `--unsafe-local` is passed, which compiles on the host with no isolation and says so loudly.
//  - Children run with `asy -safe`, TeX file access restricted to the working directory
//    (openin_any=p, openout_any=p, shell_escape=f), a minimal environment and a 20 s timeout that
//    kills the whole process tree (LaTeX grandchildren included; taskkill /T on Windows).
//  - dvisvgm runs with `--no-fonts=1`: glyphs become plain <path>s, with no <use xlink:href>, which
//    the diagram sanitizer forbids (DIA-A-06). The output is sanitized here and the sanitized bytes
//    are written, so C13 passes on the committed asset; any sanitizer removal fails the figure.
//  - Compiled figures have no <text>, so label metadata comes from the source: the smallest label
//    size is read from fontsize(...) and LaTeX size commands; anything it can't evaluate (scale(),
//    Label(..., Scale), a non-literal fontsize) gives label_pt_min: null, and C19 then warns
//    "unmeasurable" instead of passing. The record must also declare `labels` (C07).

import { type ChildProcess, type SpawnOptions, spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sanitizeSvg } from '@trainer/render';
import { parse } from 'yaml';

export const TIMEOUT_MS = 20_000;
export const MEMORY_LIMIT_BYTES = 512 * 1024 * 1024;
export const CPU_LIMIT = 2;
export const UNSAFE_LOCAL_FLAG = '--unsafe-local';

export interface Tool {
  name: string;
  found: boolean;
  version: string | null;
}

/** Minimal child environment plus TeX file-access restrictions (kpathsea paranoid mode). */
export function childEnv(src: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};
  for (const k of ['PATH', 'Path', 'SystemRoot', 'TEMP', 'TMP', 'HOME', 'USERPROFILE']) {
    if (src[k]) env[k] = src[k];
  }
  env.openin_any = 'p';
  env.openout_any = 'p';
  env.shell_escape = 'f';
  return env;
}

export function detect(name: string, args: string[] = ['--version']): Tool {
  const r = spawnSync(name, args, { encoding: 'utf8', timeout: 5_000, env: childEnv(), shell: false });
  if (r.error || r.status === null) return { name, found: false, version: null };
  const text = `${r.stdout ?? ''}${r.stderr ?? ''}`;
  const line = text.split(/\r?\n/).find((l) => /\d+\.\d+/.test(l)) ?? text.split(/\r?\n/)[0] ?? '';
  return { name, found: true, version: line.trim() || 'unknown' };
}

/** True when `p` is `root` or inside it (no `..` escape, no other drive); not a string-prefix test. */
export function isInside(root: string, p: string): boolean {
  const rel = relative(resolve(root), resolve(p));
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

// ---------------------------------------------------------------------------------------------
// Label metadata from Asymptote source

/** LaTeX size commands in the 12 pt class (Asymptote's default label size is 12 pt). */
const SIZE_COMMANDS: Readonly<Record<string, number>> = {
  tiny: 6,
  scriptsize: 8,
  footnotesize: 10,
  small: 10.95,
  normalsize: 12,
};

export interface LabelSize {
  /** Smallest label size in pt, or null when the source uses something this can't evaluate. */
  pt: number | null;
  reason: string | null;
}

/**
 * Smallest label size in the source: explicit fontsize(x) (also inside defaultpen), LaTeX size
 * commands, else Asymptote's 12 pt default. Scaled labels (`scale(`, `Scale(`, `Label(..., Scale)`)
 * and non-literal fontsize arguments can't be evaluated statically, so they give null (C19 warns).
 */
export function labelPtFromSource(src: string): LabelSize {
  const code = src.replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  if (/\b(scale|Scale|xscale|yscale)\b/.test(code))
    return { pt: null, reason: 'labels may be scaled (scale()/Scale()), size not evaluable from source' };
  const sizes: number[] = [];
  for (const m of code.matchAll(/fontsize\s*\(([^)]*)\)/g)) {
    const arg = (m[1] ?? '').split(',')[0]?.trim() ?? '';
    const lit = /^([0-9]*\.?[0-9]+)\s*(pt|bp)?$/.exec(arg);
    if (!lit) return { pt: null, reason: `fontsize(${arg}) is not a literal size` };
    sizes.push(Number(lit[1]) * (lit[2] === 'bp' ? 72.27 / 72 : 1));
  }
  for (const m of code.matchAll(/\\(tiny|scriptsize|footnotesize|small|normalsize)(?![A-Za-z])/g))
    sizes.push(SIZE_COMMANDS[m[1] as string] as number);
  return { pt: sizes.length > 0 ? Math.min(...sizes, 12) : 12, reason: null };
}

export function naturalWidthPt(svg: string): number | null {
  const m = /<svg[^>]*\swidth=['"]([0-9.]+)(pt|px)?['"]/.exec(svg);
  if (!m) return null;
  const v = Number(m[1]);
  return m[2] === 'px' ? v * 0.75 : v;
}

/**
 * Sanitizes dvisvgm output for publishing. With `--no-fonts=1` nothing should be removed; any
 * removal (e.g. a `<use>` from a dvisvgm run without that flag) fails the figure rather than
 * silently publishing a figure that lost its labels.
 */
export function postProcessSvg(svg: string): { ok: true; svg: string } | { ok: false; error: string } {
  const s = sanitizeSvg(svg);
  if (s.removed > 0) return { ok: false, error: `sanitizer removed ${s.removedNames.join(', ')}` };
  if (s.problems.length > 0) return { ok: false, error: s.problems.join('; ') };
  return { ok: true, svg: `${s.svg}\n` };
}

// ---------------------------------------------------------------------------------------------
// Container check

export interface ProbeDeps {
  readFile: (p: string) => string | null;
  interfaces: () => Record<string, { internal: boolean }[] | undefined>;
  platform: NodeJS.Platform;
}

const realProbeDeps: ProbeDeps = {
  readFile: (p) => {
    try {
      return readFileSync(p, 'utf8');
    } catch {
      return null;
    }
  },
  interfaces: () => networkInterfaces() as Record<string, { internal: boolean }[] | undefined>,
  platform: process.platform,
};

/**
 * Verifies, from inside, the isolation the Dockerfile's documented `docker run` gives: no network
 * interface except loopback (--network none), a read-only root mount (--read-only), and cgroup v2
 * limits of at most 512 MB and 2 CPUs (--memory 512m --cpus 2). Returns every unmet condition.
 */
export function sandboxProblems(deps: ProbeDeps = realProbeDeps): string[] {
  if (deps.platform !== 'linux') return [`not a Linux container (platform ${deps.platform})`];
  const problems: string[] = [];
  const nonLoopback = Object.entries(deps.interfaces())
    .filter(([, addrs]) => (addrs ?? []).some((a) => !a.internal))
    .map(([name]) => name);
  if (nonLoopback.length > 0)
    problems.push(`network interfaces present: ${nonLoopback.join(', ')} (want --network none)`);
  const mountinfo = deps.readFile('/proc/self/mountinfo');
  const rootLine = mountinfo?.split('\n').find((l) => l.split(' ')[4] === '/');
  const rootOpts = rootLine?.split(' ')[5]?.split(',') ?? [];
  if (!rootOpts.includes('ro')) problems.push('root filesystem is writable (want --read-only)');
  const mem = deps.readFile('/sys/fs/cgroup/memory.max')?.trim();
  if (!mem || mem === 'max' || !(Number(mem) <= MEMORY_LIMIT_BYTES))
    problems.push(`memory limit ${mem ?? 'unknown'} (want --memory 512m)`);
  const cpu = deps.readFile('/sys/fs/cgroup/cpu.max')?.trim().split(/\s+/);
  const quota = cpu?.[0];
  const period = Number(cpu?.[1]);
  if (!quota || quota === 'max' || !(Number(quota) / period <= CPU_LIMIT))
    problems.push(`CPU limit ${cpu?.join(' ') ?? 'unknown'} (want --cpus 2)`);
  return problems;
}

// ---------------------------------------------------------------------------------------------
// Running a child with a whole-tree timeout

export interface RunResult {
  status: number | null;
  stdout: string;
  stderr: string;
  timedOut: boolean;
  error?: string;
}

export interface RunDeps {
  spawn: (cmd: string, args: string[], opts: SpawnOptions) => ChildProcess;
  killTree: (pid: number) => void;
  platform: NodeJS.Platform;
}

/** Kills a process and all its descendants. */
export function killTree(pid: number, platform: NodeJS.Platform = process.platform): void {
  if (platform === 'win32') {
    spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'], { stdio: 'ignore' });
    return;
  }
  try {
    process.kill(-pid, 'SIGKILL'); // the child leads its own process group (detached)
  } catch {
    try {
      process.kill(pid, 'SIGKILL');
    } catch {
      // already gone
    }
  }
}

const realRunDeps: RunDeps = { spawn, killTree: (pid) => killTree(pid), platform: process.platform };

export function runWithTimeout(
  cmd: string,
  args: string[],
  opts: { cwd: string; env: NodeJS.ProcessEnv; timeoutMs?: number },
  deps: RunDeps = realRunDeps,
): Promise<RunResult> {
  const timeoutMs = opts.timeoutMs ?? TIMEOUT_MS;
  return new Promise((resolveRun) => {
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let done = false;
    const child = deps.spawn(cmd, args, {
      cwd: opts.cwd,
      env: opts.env,
      shell: false,
      // POSIX: own process group, so the timeout can kill LaTeX grandchildren with it.
      detached: deps.platform !== 'win32',
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
    const finish = (r: RunResult) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolveRun(r);
    };
    const timer = setTimeout(() => {
      timedOut = true;
      if (child.pid !== undefined) deps.killTree(child.pid);
      finish({ status: null, stdout, stderr, timedOut, error: `timed out after ${timeoutMs} ms` });
    }, timeoutMs);
    child.stdout?.on('data', (b: Buffer) => {
      if (stdout.length < 65_536) stdout += b.toString('utf8');
    });
    child.stderr?.on('data', (b: Buffer) => {
      if (stderr.length < 65_536) stderr += b.toString('utf8');
    });
    child.on('error', (e) => finish({ status: null, stdout, stderr, timedOut, error: e.message }));
    child.on('close', (code) => finish({ status: code, stdout, stderr, timedOut }));
  });
}

// ---------------------------------------------------------------------------------------------

interface Job {
  problem: string;
  n: number;
  source: string;
}

export function findJobs(contentDir: string): { jobs: Job[]; rejected: string[] } {
  const dir = join(contentDir, 'problems');
  const jobs: Job[] = [];
  const rejected: string[] = [];
  if (!existsSync(dir)) return { jobs, rejected };
  for (const f of readdirSync(dir).filter((x) => /\.ya?ml$/.test(x))) {
    const doc = parse(readFileSync(join(dir, f), 'utf8')) as {
      id?: string;
      diagrams?: { n: number; source?: string; source_file?: string }[];
    };
    for (const d of doc.diagrams ?? []) {
      if (d.source === 'asy' && d.source_file) {
        const p = resolve(contentDir, d.source_file);
        if (isInside(contentDir, p)) jobs.push({ problem: doc.id ?? f, n: d.n, source: p });
        else rejected.push(`${f} diagram ${d.n}: source_file ${d.source_file} is outside CONTENT_DIR`);
      }
    }
  }
  return { jobs, rejected };
}

export interface MainDeps {
  detect: typeof detect;
  sandboxProblems: () => string[];
}

export async function main(
  argv: string[] = process.argv.slice(2),
  deps: MainDeps = { detect, sandboxProblems: () => sandboxProblems() },
): Promise<number> {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
  const contentDir = process.env.CONTENT_DIR
    ? resolve(root, process.env.CONTENT_DIR)
    : join(root, 'fixtures', 'content');
  const asy = deps.detect('asy', ['-version']);
  const dvisvgm = deps.detect('dvisvgm', ['--version']);
  if (!asy.found || !dvisvgm.found) {
    const missing = [asy, dvisvgm].filter((t) => !t.found).map((t) => t.name);
    console.log(
      `asy:render: ${missing.join(' and ')} not found on PATH; skipping Asymptote rendering.\n` +
        '  M1 fixture diagrams are hand-authored SVG (method: original, source: svg), so nothing needs compiling.\n' +
        '  To render Asymptote figures, build and run the container in tools/asy-sandbox/Dockerfile.',
    );
    return 0;
  }
  const unsafe = argv.includes(UNSAFE_LOCAL_FLAG);
  const problems = deps.sandboxProblems();
  if (problems.length > 0 && !unsafe) {
    console.error(
      'asy:render: refusing to compile outside the sandbox container:\n' +
        problems.map((p) => `  - ${p}`).join('\n') +
        '\n  Run it as documented in tools/asy-sandbox/Dockerfile, or pass --unsafe-local to compile on' +
        ' this machine WITHOUT network, filesystem, CPU or memory isolation (trusted sources only).',
    );
    return 2;
  }
  if (problems.length > 0)
    console.warn(
      'asy:render: --unsafe-local: compiling with NO isolation (no container). Trusted sources only.',
    );
  const { jobs, rejected } = findJobs(contentDir);
  for (const r of rejected) console.error(`  ${r}`);
  console.log(`asy:render: ${asy.version}; ${dvisvgm.version}; ${jobs.length} figure(s)`);
  const outDir = join(root, 'build', 'asy');
  mkdirSync(outDir, { recursive: true });
  let failures = rejected.length;
  for (const job of jobs) {
    const name = `${job.problem}-d${job.n}`;
    const pdf = join(outDir, `${name}.pdf`);
    const svgFile = join(outDir, `${name}.svg`);
    const env = childEnv();
    const a = await runWithTimeout(
      'asy',
      ['-safe', '-noV', '-f', 'pdf', '-o', join(outDir, name), job.source],
      {
        cwd: outDir,
        env,
      },
    );
    if (a.status !== 0 || !existsSync(pdf)) {
      failures += 1;
      console.error(`  ${name}: asy failed${a.error ? ` (${a.error})` : ''}: ${a.stderr.slice(0, 400)}`);
      continue;
    }
    const raw = join(outDir, `${name}.raw.svg`);
    const d = await runWithTimeout('dvisvgm', ['--pdf', '--exact-bbox', '--no-fonts=1', '-o', raw, pdf], {
      cwd: outDir,
      env,
    });
    if (d.status !== 0 || !existsSync(raw)) {
      failures += 1;
      console.error(`  ${name}: dvisvgm failed${d.error ? ` (${d.error})` : ''}: ${d.stderr.slice(0, 400)}`);
      continue;
    }
    const post = postProcessSvg(readFileSync(raw, 'utf8'));
    if (!post.ok) {
      failures += 1;
      console.error(`  ${name}: output not publishable: ${post.error}`);
      continue;
    }
    writeFileSync(svgFile, post.svg);
    const label = labelPtFromSource(readFileSync(job.source, 'utf8'));
    const meta = {
      problem: job.problem,
      n: job.n,
      source: basename(job.source),
      toolchain: { asy: asy.version, dvisvgm: dvisvgm.version },
      natural_width_pt: naturalWidthPt(post.svg),
      label_pt_min: label.pt,
      ...(label.reason ? { label_pt_unmeasurable: label.reason } : {}),
      flags: ['-safe', '--no-fonts=1'],
      timeout_ms: TIMEOUT_MS,
      isolated: problems.length === 0,
    };
    writeFileSync(join(outDir, `${name}.json`), `${JSON.stringify(meta, null, 2)}\n`);
    console.log(
      `  ${name}: ok (${meta.natural_width_pt} pt wide, smallest label ${meta.label_pt_min ?? 'unmeasurable'} pt)`,
    );
  }
  return failures > 0 ? 1 : 0;
}

const isMain = process.argv[1] && /render\.ts$/.test(process.argv[1].replace(/\\/g, '/'));
if (isMain) process.exitCode = await main();
