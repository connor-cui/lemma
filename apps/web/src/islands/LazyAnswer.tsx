// The shuffler's tournament and proof answers (FreeAnswer, SelfAssess, a proof's SolutionToggle), loaded
// only when such a problem comes up. The default pool (AMC, AIME) never needs them, so /shuffle stays inside the 35 KB budget.
import type { FunctionComponent } from 'preact';
import { useEffect, useState } from 'preact/hooks';

type Loader = () => Promise<{ default: FunctionComponent<never> }>;

function lazy<P>(load: Loader): FunctionComponent<P> {
  let cached: FunctionComponent<P> | null = null;
  return function Lazy(props: P) {
    const [C, setC] = useState<FunctionComponent<P> | null>(() => cached);
    useEffect(() => {
      if (C) return;
      let live = true;
      void load().then((m) => {
        cached = m.default as unknown as FunctionComponent<P>;
        if (live) setC(() => cached);
      });
      return () => {
        live = false;
      };
    }, [C]);
    // biome-ignore lint/suspicious/noExplicitAny: props pass straight through to the loaded island.
    return C ? <C {...(props as any)} /> : <p class="label muted">Loading…</p>;
  };
}

export const LazyFreeAnswer = lazy<{ problemId: string; solutionUrl?: string | null; hasSolution?: boolean }>(
  () => import('./FreeAnswer') as never,
);
export const LazySelfAssess = lazy<{ problemId: string }>(() => import('./SelfAssess') as never);
export const LazySolutionToggle = lazy<{ problemId: string }>(() => import('./SolutionToggle') as never);
