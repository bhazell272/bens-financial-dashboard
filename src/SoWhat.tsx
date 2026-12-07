import { useState } from 'react';
import { useActionsState, type ActionStatus } from './lib/state';
import type { Action, SoWhat as SoWhatData } from './lib/types';

const AREA: Record<string, string> = { super: 'Super', investing: 'Shares & ETFs', everyday: 'Everyday money' };
const VERDICT: Record<SoWhatData['verdict'], string> = { act: 'Act on this', watch: 'Set a trigger', none: 'No action today' };
const STATUS: { id: ActionStatus; label: string }[] = [
  { id: 'done', label: 'Done' },
  { id: 'later', label: 'Later' },
  { id: 'skip', label: 'Not for me' },
];

/** The "So what" box after each section: what to do, and how to argue it in a meeting. */
export default function SoWhat({ data, date, section, readOnly }: { data: SoWhatData; date: string; section: string; readOnly?: boolean }) {
  const [pitchOpen, setPitchOpen] = useState(false);
  const [log, update] = useActionsState();

  const set = (a: Action, status: ActionStatus) =>
    update((s) => {
      const actions = { ...s.actions };
      if (actions[a.id]?.status === status) delete actions[a.id];
      else actions[a.id] = { status, at: new Date().toISOString(), date, section, title: a.title, kind: a.kind, area: a.area };
      return { ...s, actions };
    }, `Action ${a.id}: ${status}`);

  return (
    <aside className={`sowhat verdict-${data.verdict}`} aria-label={`So what: ${section}`}>
      <div className="sowhat-head">
        <h3>So what</h3>
        <span className="verdict">{VERDICT[data.verdict]}</span>
      </div>
      <p className="takeaway">{data.takeaway}</p>

      {data.verdict === 'none' && data.noActionWhy ? <p className="why-none">{data.noActionWhy}</p> : null}

      {data.actions.map((a) => {
        const status = log.actions[a.id]?.status;
        return (
          <div className={`action${status ? ` is-${status}` : ''}`} key={a.id}>
            <div className="action-tags">
              <span className={`tag tag-${a.kind}`}>{a.kind === 'work' ? 'Work' : `Personal · ${AREA[a.area ?? ''] ?? 'Money'}`}</span>
              {a.when ? <span className="when">{a.when}</span> : null}
            </div>
            <p className="action-title">{a.title}</p>
            <ol className="steps">
              {a.steps.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
            {!readOnly ? (
              <div className="action-status" role="group" aria-label={`What you did with: ${a.title}`}>
                {STATUS.map((s) => (
                  <button key={s.id} type="button" aria-pressed={status === s.id} onClick={() => set(a, s.id)}>
                    {s.label}
                  </button>
                ))}
              </div>
            ) : null}
            {a.kind === 'personal' ? <p className="fine">General information, not personal financial advice. Check what fits your own situation.</p> : null}
          </div>
        );
      })}

      {data.pitch ? (
        <div className="pitch">
          <button type="button" className="pitch-toggle" aria-expanded={pitchOpen} onClick={() => setPitchOpen((o) => !o)}>
            <span>Pitch it in a meeting</span>
            <span aria-hidden="true">{pitchOpen ? '−' : '+'}</span>
          </button>
          {pitchOpen ? (
            <div className="pitch-body">
              <div>
                <span className="pitch-label">Lead with</span>
                <p className="pitch-answer">{data.pitch.answer}</p>
              </div>
              <div>
                <span className="pitch-label">Because</span>
                <ol className="reasons">
                  {data.pitch.reasons.map((r, i) => (
                    <li key={i}>
                      <b>{/[.!?:]$/.test(r.point.trim()) ? r.point.trim() : `${r.point.trim()}.`}</b> {r.evidence}
                    </li>
                  ))}
                </ol>
              </div>
              <div>
                <span className="pitch-label">Why it matters for the bank</span>
                <p>{data.pitch.whyBank}</p>
              </div>
              <div>
                <span className="pitch-label">They'll push back with</span>
                <p>{data.pitch.risk}</p>
              </div>
              <div>
                <span className="pitch-label">Your ask</span>
                <p className="pitch-ask">{data.pitch.ask}</p>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </aside>
  );
}
