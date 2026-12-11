import { useCallback, useId, useMemo, useState, type FormEvent } from 'react';
import { sanitizeUntrustedInput } from './agent/sanitizePrompt';
import {
  DraftAppealSchema,
  EVIDENCE_ARCHIVE,
  useWebMcpToolkit,
  type StagedAppeal,
} from './agent/webmcpRegistry';
import {
  CopilotProvider,
  useCopilotDispatch,
  useCopilotState,
} from './context/CopilotProvider';

function CopilotWorkspace() {
  const state = useCopilotState();
  const dispatch = useCopilotDispatch();

  const reelSelectId = useId();
  const authorId = useId();
  const summaryId = useId();

  const [authorTag, setAuthorTag] = useState('');
  const [summary, setSummary] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleStageAppeal = useCallback(
    (appeal: StagedAppeal) => {
      dispatch({ type: 'STAGE_APPEAL', appeal });
    },
    [dispatch]
  );

  useWebMcpToolkit({ onStageAppeal: handleStageAppeal });

  const activeEvidence = useMemo(
    () => EVIDENCE_ARCHIVE[state.selectedReelId],
    [state.selectedReelId]
  );

  const handleDraftSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const sanitized = sanitizeUntrustedInput(summary);
    if (sanitized.flagged) {
      setError(`Blocked untrusted input: ${sanitized.reasons.join('; ')}`);
      return;
    }

    const parsed = DraftAppealSchema.safeParse({
      reelId: state.selectedReelId,
      authorTag,
      summary: sanitized.sanitized,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid appeal draft');
      return;
    }

    dispatch({
      type: 'REQUEST_CONSENT',
      payload: parsed.data,
    });
  };

  const approvePendingAppeal = () => {
    const req = state.pendingConsent;
    if (!req) return;
    handleStageAppeal({
      id: `appeal-${Date.now()}`,
      reelId: req.reelId,
      authorTag: req.authorTag,
      summary: req.summary,
      status: 'staged',
      stagedAt: new Date().toISOString(),
    });
    setSummary('');
  };

  return (
    <div className="copilot-shell">
      <header className="copilot-header">
        <h1>Agentic WebMCP Evidence &amp; Chat Copilot</h1>
        <p>
          W3C WebMCP <code>navigator.modelContext</code> · Mandatory HITL Consent ·{' '}
          <a href="/llms.txt">/llms.txt</a>
        </p>
      </header>

      <main className="copilot-grid">
        <section className="panel" aria-label="Telemetry & Ban Timeline Inspector">
          <h2>Evidence Telemetry Inspector</h2>
          <div className="field-group">
            <label htmlFor={reelSelectId}>Select Evidence Reel</label>
            <select
              id={reelSelectId}
              value={state.selectedReelId}
              onChange={(e) =>
                dispatch({ type: 'SELECT_REEL', reelId: e.target.value })
              }
            >
              {Object.values(EVIDENCE_ARCHIVE).map((rec) => (
                <option key={rec.reelId} value={rec.reelId}>
                  {rec.player} — {rec.reelId}
                </option>
              ))}
            </select>
          </div>

          {activeEvidence && (
            <dl className="telemetry-dl">
              <div>
                <dt>Player</dt>
                <dd>{activeEvidence.player}</dd>
              </div>
              <div>
                <dt>FPS</dt>
                <dd>{activeEvidence.fps.toFixed(1)}</dd>
              </div>
              <div>
                <dt>Vertical Recoil</dt>
                <dd>{activeEvidence.verticalRecoilDeg.toFixed(1)}°</dd>
              </div>
              <div>
                <dt>Sync Offset</dt>
                <dd>{activeEvidence.syncOffsetMs}ms</dd>
              </div>
              <div>
                <dt>Ban Log</dt>
                <dd>{activeEvidence.banTimestamp}</dd>
              </div>
              <div>
                <dt>Handcam POV</dt>
                <dd>{activeEvidence.handcamTimestamp}</dd>
              </div>
            </dl>
          )}
        </section>

        <section className="panel" aria-label="Draft Community Appeal">
          <h2>Draft Community Appeal (Consent-Gated)</h2>
          <form className="appeal-form" onSubmit={handleDraftSubmit} noValidate>
            <div className="field-group">
              <label htmlFor={authorId}>Author Tag</label>
              <input
                id={authorId}
                type="text"
                value={authorTag}
                onChange={(e) => setAuthorTag(e.target.value)}
                placeholder="AnalystUIT"
              />
            </div>

            <div className="field-group">
              <label htmlFor={summaryId}>Appeal Summary</label>
              <textarea
                id={summaryId}
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Summarize verified handcam telemetry proof…"
              />
            </div>

            {error && (
              <p className="alert-error" role="alert">
                {error}
              </p>
            )}

            <button type="submit" className="primary-btn">
              Stage Appeal Draft
            </button>
          </form>

          {state.pendingConsent && (
            <div className="consent-box" role="region" aria-label="Human-in-the-loop consent gate">
              <h3>Confirm State Mutation</h3>
              <p>
                Approve staging appeal for <strong>{state.pendingConsent.reelId}</strong> by{' '}
                <strong>{state.pendingConsent.authorTag}</strong>?
              </p>
              <blockquote>{state.pendingConsent.summary}</blockquote>
              <div className="consent-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => dispatch({ type: 'CANCEL_CONSENT' })}
                >
                  Deny
                </button>
                <button
                  type="button"
                  className="primary-btn"
                  onClick={approvePendingAppeal}
                >
                  Approve &amp; Stage
                </button>
              </div>
            </div>
          )}
        </section>

        <section className="panel panel--full" aria-label="Staged Appeals Log">
          <h2>Staged Appeals ({state.stagedAppeals.length})</h2>
          {state.stagedAppeals.length === 0 ? (
            <p className="muted">No appeals staged yet.</p>
          ) : (
            <ul className="appeal-list">
              {state.stagedAppeals.map((appeal) => (
                <li key={appeal.id} className="appeal-item">
                  <strong>
                    {appeal.authorTag} · {appeal.reelId}
                  </strong>
                  <p>{appeal.summary}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <CopilotProvider>
      <CopilotWorkspace />
    </CopilotProvider>
  );
}
