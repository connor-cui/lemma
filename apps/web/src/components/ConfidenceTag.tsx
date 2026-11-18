// ConfidenceTag (§9.3, §7.7): "Rough guess", "Early rating · 23 tries", "Solid rating · 214 tries".
import { ratingLabel, stateDetail, stateLabel } from '@trainer/core/difficulty/state';
import type { RatingState } from '@trainer/core/types';

interface Props {
  state: RatingState;
  /** Evidence count. Leave it out when unknown: the label then has no count (UI-A-17). */
  tries?: number;
  /** Show the one-line detail ("Based only on where it sits in the exam."). */
  detail?: boolean;
  /**
   * An original problem: it isn't in an exam, so its rough prior is the author's band (§7.9), not its
   * position. The rough detail says so (UI-B-04).
   */
  original?: boolean;
}

const ORIGINAL_ROUGH = "Based only on the author's estimate.";

export default function ConfidenceTag({ state, tries, detail = false, original = false }: Props) {
  const text = original && state === 'rough' ? ORIGINAL_ROUGH : stateDetail(state);
  return (
    <span class="ctag">
      <span class="ctag-label">{tries === undefined ? stateLabel(state) : ratingLabel(state, tries)}</span>
      {detail && <span class="ctag-detail"> {text}</span>}
    </span>
  );
}
