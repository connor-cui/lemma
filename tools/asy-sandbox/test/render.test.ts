// asy:render logic, tested with mocks (Asymptote and dvisvgm are not installed here). DIA-A-06/07/08.

import type { ChildProcess, SpawnOptions } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DiagramSchema, ProblemSchema } from '@trainer/content-schema';
import { c06, c07, c13, c19, prepareFields, sha256Hex, type TierORecord } from '@trainer/render';
import { describe, expect, it } from 'vitest';
import {
  childEnv,
  isInside,
  labelPtFromSource,
  main,
  type ProbeDeps,
  postProcessSvg,
  runWithTimeout,
  sandboxProblems,
} from '../src/render';

const golden = (f: string) => readFileSync(join(import.meta.dirname, 'golden', f), 'utf8');

describe('path containment (DIA-A-07)', () => {
  it('rejects siblings with a shared prefix and .. escapes', () => {
    expect(isInside('/repo/content', '/repo/content/figs/a.asy')).toBe(true);
    expect(isInside('/repo/content', '/repo/content')).toBe(true);
    expect(isInside('/repo/content', '/repo/content-evil/a.asy')).toBe(false);
    expect(isInside('/repo/content', '/repo/content/../secrets/a.asy')).toBe(false);
    expect(isInside('/repo/content', '/etc/passwd')).toBe(false);
  });
});

describe('child environment', () => {
  it('passes only PATH-like variables and restricts TeX file access', () => {
    const env = childEnv({ PATH: '/bin', AWS_SECRET_ACCESS_KEY: 'x', GITHUB_TOKEN: 'y' });
    expect(env).toEqual({ PATH: '/bin', openin_any: 'p', openout_any: 'p', shell_escape: 'f' });
  });
});

describe('container check (DIA-A-07)', () => {
  const files: Record<string, string> = {
    '/proc/self/mountinfo':
      '600 500 0:50 / / ro,relatime master:1 - overlay overlay ro\n601 600 0:51 / /tmp rw - tmpfs tmpfs rw',
    '/sys/fs/cgroup/memory.max': '536870912\n',
    '/sys/fs/cgroup/cpu.max': '200000 100000\n',
  };
  const deps = (over: Partial<ProbeDeps> = {}, f = files): ProbeDeps => ({
    readFile: (p) => f[p] ?? null,
    interfaces: () => ({ lo: [{ internal: true }] }),
    platform: 'linux',
    ...over,
  });

  it('passes inside the documented docker run', () => {
    expect(sandboxProblems(deps())).toEqual([]);
  });

  it('reports each missing isolation property', () => {
    expect(
      sandboxProblems(
        deps({ interfaces: () => ({ lo: [{ internal: true }], eth0: [{ internal: false }] }) }),
      ),
    ).toEqual(['network interfaces present: eth0 (want --network none)']);
    const rw = { ...files, '/proc/self/mountinfo': '600 500 0:50 / / rw,relatime - overlay overlay rw' };
    expect(sandboxProblems(deps({}, rw))).toEqual(['root filesystem is writable (want --read-only)']);
    const noLimits = { ...files, '/sys/fs/cgroup/memory.max': 'max', '/sys/fs/cgroup/cpu.max': 'max 100000' };
    expect(sandboxProblems(deps({}, noLimits))).toHaveLength(2);
    expect(sandboxProblems(deps({ platform: 'win32' }))).toEqual(['not a Linux container (platform win32)']);
  });

  it('main refuses to compile outside the container unless --unsafe-local is given', async () => {
    const found = (name: string) => ({ name, found: true, version: '1.0' });
    const outside = { detect: found, sandboxProblems: () => ['network interfaces present: eth0'] };
    expect(await main([], outside)).toBe(2);
    // With the flag it proceeds (the fixture content has no Asymptote figures, so nothing runs).
    expect(await main(['--unsafe-local'], outside)).toBe(0);
    // Missing tools: print and exit 0 (CONTRACTS), whatever the sandbox state.
    const missing = (name: string) => ({ name, found: false, version: null });
    expect(await main([], { detect: missing, sandboxProblems: () => ['x'] })).toBe(0);
  });
});

class FakeChild extends EventEmitter {
  pid = 4242;
  stdout = new EventEmitter();
  stderr = new EventEmitter();
}

describe('whole-tree timeout (DIA-A-07)', () => {
  it('kills the process tree on timeout and starts POSIX children in their own group', async () => {
    const killed: number[] = [];
    let opts: SpawnOptions | undefined;
    const child = new FakeChild();
    const r = await runWithTimeout(
      'asy',
      ['x.asy'],
      { cwd: '/tmp', env: {}, timeoutMs: 20 },
      {
        spawn: (_c, _a, o) => {
          opts = o;
          return child as unknown as ChildProcess;
        },
        killTree: (pid) => killed.push(pid),
        platform: 'linux',
      },
    );
    expect(r.timedOut).toBe(true);
    expect(killed).toEqual([4242]);
    expect(opts?.detached).toBe(true);
    expect(opts?.shell).toBe(false);
  });

  it('returns the exit status when the child finishes in time', async () => {
    const child = new FakeChild();
    const p = runWithTimeout(
      'dvisvgm',
      [],
      { cwd: '/tmp', env: {}, timeoutMs: 5_000 },
      {
        spawn: () => child as unknown as ChildProcess,
        killTree: () => {
          throw new Error('must not kill');
        },
        platform: 'win32',
      },
    );
    child.stdout.emit('data', Buffer.from('ok'));
    child.emit('close', 0);
    expect(await p).toEqual({ status: 0, stdout: 'ok', stderr: '', timedOut: false });
  });
});

describe('label size from Asymptote source (DIA-A-08)', () => {
  it('reads literal fontsize and LaTeX size commands, defaulting to 12 pt', () => {
    expect(labelPtFromSource('draw((0,0)--(1,1)); label("$A$", (0,0));')).toEqual({ pt: 12, reason: null });
    expect(labelPtFromSource('defaultpen(fontsize(9pt)); label("A",(0,0));').pt).toBe(9);
    expect(labelPtFromSource('label("\\tiny A",(0,0)); label("B",(1,1),fontsize(10));').pt).toBe(6);
    expect(labelPtFromSource('label("\\scriptsize $x$",(0,0));').pt).toBe(8);
  });

  it('returns null (unmeasurable) for scaled labels and non-literal sizes', () => {
    expect(labelPtFromSource('label(scale(0.5)*"A",(0,0));').pt).toBeNull();
    expect(labelPtFromSource('label(Label("A", Scale), (0,0));').pt).toBeNull();
    expect(labelPtFromSource('real s = 7; defaultpen(fontsize(s));').pt).toBeNull();
    // Commented-out code doesn't count.
    expect(labelPtFromSource('// scale(2)\nlabel("A",(0,0));').pt).toBe(12);
  });
});

describe('dvisvgm output through the sanitizer and checks (DIA-A-06)', () => {
  it('rejects default dvisvgm output: glyphs drawn with <use xlink:href> would be stripped', () => {
    const r = postProcessSvg(golden('dvisvgm-default-use.svg'));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/sanitizer removed/);
  });

  it('publishes --no-fonts=1 output, which then passes C06, C07, C13 and C19', () => {
    const r = postProcessSvg(golden('dvisvgm-no-fonts-1.svg'));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.svg).not.toContain('<use');
    expect(r.svg).not.toContain('<!--');
    // Sanitizing the published bytes again changes nothing (C13 compares against the input).
    expect(postProcessSvg(r.svg)).toEqual(r);
    const bytes = new TextEncoder().encode(r.svg);
    const meta = DiagramSchema.parse({
      n: 1,
      role: 'statement',
      file: 'd.svg',
      sha256: sha256Hex(bytes),
      mime: 'image/svg+xml',
      width: 240,
      height: 80,
      source: 'asy',
      source_file: 'figs/d.asy',
      method: 'original',
      labels: ['P', 'Q'],
      label_pt_min: 12,
      natural_width_pt: 180,
      not_to_scale: false,
      not_to_scale_reviewed: true,
      not_to_scale_evidence: 'Drawn to scale from the stated coordinates.',
      alt: 'Horizontal segment with endpoints labelled P and Q.',
      alt_author: 'a',
      alt_reviewed_by: 'b',
      alt_gives_away_answer: false,
      validation_status: 'human_approved',
    });
    const problem = ProblemSchema.parse({
      id: 'o-0100',
      tier: 'O',
      format: 'int_0_999',
      status: 'approved',
      published: true,
      rights: 'own',
      statement: 'Segment \\(PQ\\) is drawn below. {{diagram:1}} What is \\(2 + 2\\)?',
      choices: null,
      answer: 4,
      hints: [{ level: 1, src: 'Add.' }],
      solution: { src: 'It is \\(4\\).' },
      diagrams: [meta],
      intended_band: { contest: 'amc10', n: 1 },
      program: 'on_ramp',
      author: 'a',
      created_at: '2026-11-17',
    });
    const rec: TierORecord = {
      kind: 'tier_o',
      id: problem.id,
      file: 'x.yaml',
      problem,
      fields: prepareFields(problem),
      diagrams: [{ meta, display: { path: 'd.svg', bytes }, original: null }],
      screenshots: [],
      grants: [],
      fixtureMode: true,
      snapshot: null,
    };
    expect(c06(rec).result).toBe('pass');
    expect(c07(rec).result).toBe('pass');
    expect(c13(rec).result).toBe('pass');
    // 12 pt labels in a 180 pt figure: 16 px × 325 / 240 ≈ 21.7 px.
    expect(c19(rec).result).toBe('pass');
  });
});
