// One answer-sheet row control (§9.4.3, §9.9 item 3): AMC rows are a labelled radio group of five 44 x 44
// choice tiles plus a 44 px "–" blank tile; AIME rows are a 3-digit numeric field. Focus never moves on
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

const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

export default function AnswerInput({ n, format, name, value, label, disabled = false, onChange }: Props) {
  if (format === 'mc5') {
    return (
      <div role="radiogroup" aria-label={label} class="tiles" data-row={n}>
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
            <span aria-hidden="true">–</span>
            <span class="visually-hidden">Blank</span>
          </span>
        </label>
      </div>
    );
  }
  return (
    <input
      type="text"
      class="aime-field"
      name={name}
      aria-label={label}
      inputMode="numeric"
      pattern="[0-9]*"
      maxLength={3}
      autoComplete="off"
      enterKeyHint="next"
      value={value ?? ''}
      disabled={disabled}
      data-row={n}
      onInput={(e) => {
        const el = e.currentTarget;
        // NFKC first: full-width digits typed with an IME ("１２") become ASCII instead of vanishing
        // (GRD-A-05).
        const digits = el.value
          .normalize('NFKC')
          .replace(/[^0-9]/g, '')
          .slice(0, 3);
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
  );
}
