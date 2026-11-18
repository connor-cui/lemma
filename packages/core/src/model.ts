// Response model (§7.1, §8.2): P(correct) = c + (1 − c)·σ(θ − b), discrimination fixed at 1.

import { GUESS_FLOOR_INT, GUESS_FLOOR_MC5, RETRY_GUESS_FLOOR_MC5 } from './config/defaults';
import { sigmoid } from './math/exp';
import type { AnswerFormat } from './types';

/** Guessing floor c: 0.2 for mc5, 0 for integer answers; c′ = 0.25 for an mc5 retry (§8.2). */
export function guessFloor(format: AnswerFormat, opts: { retry?: boolean } = {}): number {
  if (format === 'int_0_999') return GUESS_FLOOR_INT;
  return opts.retry ? RETRY_GUESS_FLOOR_MC5 : GUESS_FLOOR_MC5;
}

/** P(correct) for ability θ and difficulty b on one logit scale (§7.1). */
export function pCorrect(
  theta: number,
  b: number,
  format: AnswerFormat,
  opts: { retry?: boolean } = {},
): number {
  const c = guessFloor(format, opts);
  return c + (1 - c) * sigmoid(theta - b);
}

/**
 * P(correct) integrating over b's uncertainty for prior-only items (§8.2):
 * z → z / √(1 + π·sd_b²/8).
 */
export function pCorrectUncertain(
  theta: number,
  b: number,
  sdB: number,
  format: AnswerFormat,
  opts: { retry?: boolean } = {},
): number {
  const c = guessFloor(format, opts);
  const z = (theta - b) / Math.sqrt(1 + (Math.PI * sdB * sdB) / 8);
  return c + (1 - c) * sigmoid(z);
}
