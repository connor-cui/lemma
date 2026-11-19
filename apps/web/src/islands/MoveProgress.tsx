// Settings → Move your progress (§10.7 items 3 and 5, UI-B-01). Three small steps on top of
// @trainer/local: make a transfer code (to copy into another browser or the Home Screen app), paste a
// transfer code, and import a backup file. Imports always merge, so nothing on this device is deleted;
// when the merge would replace newer progress (`older`) or drop answers (`would_lose`), the student
// sees why and has to choose "anyway" explicitly. Every message is plain words (§9.5).
import { useRef, useState } from 'preact/hooks';
import type { Failure, ParsedBackup, Preview } from '../lib/transfer';
import { conflictText, incomingText, type SummaryLike } from '../lib/transfer-text';

const lib = () => import('../lib/transfer');

interface Plan {
  summary: SummaryLike;
  /** Shown instead of the normal confirm when the import needs "anyway". */
  conflict: string | null;
}

/** Preview, then apply (with "anyway" only after a stated conflict). */
function ImportStep(props: {
  id: string;
  plan: Plan | null;
  fail: Failure | null;
  busy: boolean;
  onApply: (force: boolean) => void;
  onCancel: () => void;
}) {
  const { id, plan, fail, busy, onApply, onCancel } = props;
  return (
    <>
      {fail && (
        <p class="field-error" role="alert" data-testid={`${id}-error`}>
          {fail.message}
        </p>
      )}
      {plan && (
        <div class="notice" data-testid={`${id}-plan`}>
          <p>{incomingText(plan.summary)}</p>
          {plan.conflict && <p data-testid={`${id}-conflict`}>{plan.conflict}</p>}
          <div class="btn-row">
            {plan.conflict ? (
              <button type="button" class="btn btn-danger" disabled={busy} onClick={() => onApply(true)}>
                Bring it over anyway
              </button>
            ) : (
              <button type="button" class="btn btn-primary" disabled={busy} onClick={() => onApply(false)}>
                Bring it over
              </button>
            )}
            <button type="button" class="btn" disabled={busy} onClick={onCancel}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </>
  );
}

const planOf = (p: Preview): Plan => ({
  summary: p.summary,
  conflict: p.conflict ?? conflictText(p.summary),
});

export default function MoveProgress() {
  const [code, setCode] = useState<string | null>(null);
  const [codeNote, setCodeNote] = useState('');
  const [paste, setPaste] = useState('');
  const [pastePlan, setPastePlan] = useState<Plan | null>(null);
  const [pasteFail, setPasteFail] = useState<Failure | null>(null);
  const [backup, setBackup] = useState<ParsedBackup | null>(null);
  const [filePlan, setFilePlan] = useState<Plan | null>(null);
  const [fileFail, setFileFail] = useState<Failure | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const codeRef = useRef<HTMLTextAreaElement>(null);

  async function run<T>(fn: () => Promise<T>, onFail: (f: Failure) => void): Promise<T | undefined> {
    setBusy(true);
    setStatus('');
    try {
      return await fn();
    } catch (e) {
      const m = await lib();
      onFail(m.failure(e));
      return undefined;
    } finally {
      setBusy(false);
    }
  }

  /** A refused apply carries its summary: show it as a plan that needs "anyway". */
  const refusedPlan = (f: Failure): Plan | null =>
    f.reason && f.summary
      ? { summary: f.summary, conflict: f.message.replace(/ Nothing was changed\.$/, '') }
      : null;

  async function makeCode() {
    const r = await run(
      async () => (await lib()).makeCode(),
      (f) => setCodeNote(f.message),
    );
    if (!r) return;
    setCode(r.code);
    setCodeNote(
      r.withinTarget
        ? 'Copy this code, then paste it in Settings on the other browser or in the Home Screen app.'
        : 'This code is long. A backup file may be easier to move.',
    );
    requestAnimationFrame(() => codeRef.current?.focus());
  }

  async function copyCode() {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setStatus('Code copied.');
    } catch {
      codeRef.current?.select();
      setStatus('Select the code and copy it.');
    }
  }

  async function checkCode() {
    setPastePlan(null);
    setPasteFail(null);
    const p = await run(
      async () => (await lib()).previewCode(paste),
      (f) => setPasteFail(f),
    );
    if (p) setPastePlan(planOf(p));
  }

  async function applyCode(force: boolean) {
    const summary = await run(
      async () => (await lib()).applyCode(paste, force),
      (f) => {
        setPasteFail(f);
        setPastePlan(refusedPlan(f));
      },
    );
    if (!summary) return;
    setPastePlan(null);
    setPasteFail(null);
    setPaste('');
    setStatus('Your progress was brought over. Reload any open pages to see it.');
  }

  async function chooseFile(file: File | undefined) {
    setFilePlan(null);
    setFileFail(null);
    setBackup(null);
    if (!file) return;
    const parsed = await run(
      async () => (await lib()).readBackup(file),
      (f) => setFileFail(f),
    );
    if (!parsed) return;
    setBackup(parsed);
    const p = await run(
      async () => (await lib()).previewBackupFile(parsed),
      (f) => setFileFail(f),
    );
    if (p) setFilePlan(planOf(p));
  }

  async function applyFile(force: boolean) {
    const b = backup;
    if (!b) return;
    const summary = await run(
      async () => (await lib()).importBackupFile(b, force),
      (f) => {
        setFileFail(f);
        setFilePlan(refusedPlan(f));
      },
    );
    if (!summary) return;
    setFilePlan(null);
    setFileFail(null);
    setBackup(null);
    setStatus('The backup was imported. Reload any open pages to see it.');
  }

  return (
    <div class="move-progress" data-testid="move-progress">
      {/* Two grouped cards, each under its overline caption (LAYOUT-R08). */}
      <section class="settings-sub" aria-labelledby="send-h">
        <h3 id="send-h" class="t-overline">
          Send your progress
        </h3>
        <div class="card">
          <p>
            Make a transfer code here, then paste it on the other side. It holds your answers, graded exams
            and ratings.
          </p>
          <div class="btn-row">
            <button type="button" class="btn" onClick={makeCode} disabled={busy}>
              Make a transfer code
            </button>
            {code && (
              <button type="button" class="btn" onClick={copyCode}>
                Copy the code
              </button>
            )}
          </div>
          {code && (
            <textarea
              ref={codeRef}
              class="transfer-code"
              readOnly
              rows={4}
              aria-label="Your transfer code"
              data-testid="transfer-code"
              value={code}
            />
          )}
          {codeNote && <p class="field-hint">{codeNote}</p>}
        </div>
      </section>

      <section class="settings-sub" aria-labelledby="bring-h">
        <h3 id="bring-h" class="t-overline">
          Bring progress here
        </h3>
        <div class="card">
          <label for="paste-code">Paste a transfer code</label>
          <textarea
            id="paste-code"
            class="transfer-code"
            rows={4}
            autoComplete="off"
            spellcheck={false}
            value={paste}
            aria-invalid={pasteFail ? 'true' : undefined}
            aria-describedby={pasteFail ? 'paste-error' : undefined}
            onInput={(e) => {
              setPaste(e.currentTarget.value);
              setPastePlan(null);
              setPasteFail(null);
            }}
          />
          {/* The message sits right under the field it is about (CMPB-05). */}
          {pasteFail && (
            <p class="field-error" id="paste-error" role="alert" data-testid="paste-error">
              {pasteFail.message}
            </p>
          )}
          <div class="btn-row">
            <button type="button" class="btn" onClick={checkCode} disabled={busy || paste.trim() === ''}>
              Check the code
            </button>
          </div>
          <ImportStep
            id="paste"
            plan={pastePlan}
            fail={null}
            busy={busy}
            onApply={applyCode}
            onCancel={() => {
              setPastePlan(null);
              setPasteFail(null);
            }}
          />

          <label for="backup-file">Or import a backup file</label>
          <input
            id="backup-file"
            type="file"
            accept="application/json,.json"
            onChange={(e) => void chooseFile(e.currentTarget.files?.[0])}
          />
          <ImportStep
            id="file"
            plan={filePlan}
            fail={fileFail}
            busy={busy}
            onApply={applyFile}
            onCancel={() => {
              setFilePlan(null);
              setFileFail(null);
            }}
          />
        </div>
      </section>
      <p role="status" aria-live="polite" data-testid="move-status">
        {status}
      </p>
    </div>
  );
}
