// One answer-sheet row control (§9.4.3, §9.9 item 3): AMC rows are a labelled radio group of five 36 px
// bubbles (44 x 44 hit areas) on a track, plus a "–" blank control; AIME rows are a 3-digit numeric field. Focus never moves on
// its own (§9.9 item 12): Enter/Next on an AIME field moves on only because the student pressed it.
interface Props {
  n: number;
  format: 'mc5' | 'int_0_999';
  name: string;
  value: string | null;
  label: string;
  disabled?: boolean;
  onChange: (value: string | null) => void;
}

import { useState } from 'preact/hooks';

const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

export default function AnswerInput({ n, format, name, value, label, disabled = false, onChange }: Props) {
  const [bad, setBad] = useState<string | null>(null);
  if (format === 'mc5') {
    return (
      <div role="radiogroup" aria-label={label} class="tiles" data-row={n}>
        {/* The blank "–" comes first (WB-04): it is the checked radio of an unanswered row, so arrow keys
            from it go to A in every engine (WebKit doesn’t wrap from the last radio). */}
        <label class="tile tile-blank">
          <input
            type="radio"
            name={name}
            value=""
            checked={value === null}
            disabled={disabled}
            onChange={() => onChange(null)}
          />
          <span>
            <span aria-hidden="true">×</span>
            <span class="visually-hidden">Blank</span>
          </span>
        </label>
        {/* The bubble track (visual spec §3.7): one pill holding the five letters. */}
        <span class="track">
          {LETTERS.map((l) => (
            <label class="tile" key={l}>
              <input
                type="radio"
                name={name}
                value={l}
                checked={value === l}
                disabled={disabled}
                onChange={() => onChange(l)}
              />
              <span>{l}</span>
            </label>
          ))}
        </span>
      </div>
    );
  }
  const errId = `${name}-err`;
  return (
    <>
      <input
        type="text"
        class="aime-field"
        name={name}
        aria-label={label}
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        enterKeyHint="next"
        value={bad ?? value ?? ''}
        disabled={disabled}
        data-row={n}
        aria-invalid={bad !== null ? 'true' : undefined}
        aria-describedby={bad !== null ? errId : undefined}
        onInput={(e) => {
          const el = e.currentTarget;
          // NFKC first: full-width digits typed with an IME ("１２") become ASCII instead of vanishing
          // (GRD-A-05).
          const raw = el.value.normalize('NFKC');
          const digits = raw.replace(/[^0-9]/g, '');
          // More than 3 digits or a minus sign is never cut or flipped silently (TA-06): the row says so
          // and counts as blank until it is fixed.
          if (digits.length > 3 || raw.includes('-')) {
            setBad(raw);
            onChange(null);
            return;
          }
          setBad(null);
          if (digits !== el.value) el.value = digits;
          onChange(digits === '' ? null : digits);
        }}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          const fields = [
            ...document.querySelectorAll<HTMLInputElement>(
              `input.aime-field[name^="${name.replace(/\d+$/, '')}"]`,
            ),
          ];
          const i = fields.indexOf(e.currentTarget);
          fields[i + 1]?.focus();
        }}
      />
      {bad !== null && (
        <span class="field-error row-error" id={errId} data-testid={`row-error-${n}`}>
          Enter a whole number from 0 to 999.
        </span>
      )}
    </>
  );
}
