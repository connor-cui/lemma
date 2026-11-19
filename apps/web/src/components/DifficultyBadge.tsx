// DifficultyBadge (§9.3): D value plus a small meter. The text carries the meaning; the glyph is
// aria-hidden. Rough guesses show "≈" and a dotted outline (§7.7). Static in Astro pages, reused by islands.
// `d` is the unrounded D; the number, the glyph and the ramp all use `displayForState(d, state)`, the one
// rounding at display time (round-A rule 1).
import { displayForState, formatDisplay } from '@trainer/core/difficulty/scale';
import type { RatingState } from '@trainer/core/types';

/** Ramp step (0–7) for a D value: 8 steps of 1.25 D (§9.7). */
export function rampStep(d: number): number {
  return Math.max(0, Math.min(7, Math.floor(d / 1.25)));
}

interface Props {
  d: number;
  state: RatingState;
}

export default function DifficultyBadge({ d, state }: Props) {
  const shown = displayForState(d, state);
  const step = rampStep(shown);
  // A level meter: five short vertical bars, round(D/2) of them filled in the ramp colour (CMPB-06,
  // RB-COL-02). It reads at caption size and never looks like a switch. A rough guess is said by the "≈"
  // in the number, not by a dashed outline.
  const filled = Math.max(1, Math.min(5, Math.ceil(shown / 2)));
  return (
    <span class={`dbadge${state === 'rough' ? ' dbadge-rough' : ''}`}>
      <span class="dmeter" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} class={i < filled ? `dmeter-bar ramp-${step}` : 'dmeter-bar'} />
        ))}
      </span>
      <span class="dbadge-text">
        <span class="visually-hidden">Difficulty </span>
        <span aria-hidden="true">D </span>
        {formatDisplay(d, state)}
        <span class="visually-hidden"> out of 10</span>
      </span>
    </span>
  );
}
