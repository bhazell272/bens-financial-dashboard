import { useEffect, useState } from 'react';
import { Empty, Icon } from '../ui';
import { addDays, loadJson, longDate, useDay, useIndex } from '../lib/data';
import { useDayState, type DayState } from '../lib/state';
import { readState } from '../lib/sync';
import type { Day } from '../lib/types';

// The Quiz tab is a review: questions you got wrong in the last week (section
// questions and older daily multiple choice) come back until you get them
// right, followed by today's written "explain why" answer.

interface Item {
  key: string; // review answer key in today's state
  id: string;
  q: string;
  options: string[];
  answer: number;
  explain: string;
  from: string; // e.g. "Monday 7 December · Westpac"
}

const REVIEW_DAYS = 7;
const MAX_ITEMS = 10;

function useReviewItems(latest: string | null, todayState: DayState): { items: Item[] | null } {
  const [items, setItems] = useState<Item[] | null>(null);
  const { data: index } = useIndex();
  useEffect(() => {
    if (!latest || !index) return;
    let live = true;
    const cutoff = addDays(latest, -REVIEW_DAYS);
    const days = index.days.filter((d) => d >= cutoff);
    Promise.all(
      days.map(async (date) => {
        const [day, st] = await Promise.all([loadJson<Day>(`days/${date}.json`), readState<DayState>(`days/${date}.json`)]);
        const answers = st?.quiz ?? {};
        const out: Item[] = [];
        if (!day) return out;
        const push = (id: string, q: string, options: string[], answer: number, explain: string, section: string) => {
          const a = answers[id];
          if (typeof a !== 'number' || a === answer) return; // only answered-and-wrong
          out.push({ key: `review:${id}`, id, q, options, answer, explain, from: `${longDate(date)} · ${section}` });
        };
        for (const s of day.sections) for (const c of s.check ?? []) push(c.id, c.q, c.options, c.answer, c.explain, s.name);
        for (const q of day.quiz) if (q.type === 'mc') push(q.id, q.q, q.options, q.answer, q.explain, q.from ?? 'Daily quiz');
        return out;
      }),
    ).then((lists) => live && setItems(lists.flat().slice(0, MAX_ITEMS)));
    return () => {
      live = false;
    };
  }, [latest, index]);
  // Hide ones already put right in today's review.
  const visible = items?.filter((it) => todayState.quiz[it.key] !== it.answer) ?? null;
  return { items: items === null ? null : (visible ?? []) };
}

export default function Quiz() {
  const { data: index } = useIndex();
  const day = index?.latest ?? null;
  const { data, loading } = useDay(day);
  const [state, update] = useDayState(day);
  const { items } = useReviewItems(day, state);
  const [queue, setQueue] = useState<Item[] | null>(null);
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState('');

  // Freeze the queue once loaded, so answering doesn't reshuffle it.
  useEffect(() => {
    if (queue === null && items !== null) setQueue(items);
  }, [items, queue]);

  if (loading || queue === null) return <div className="page focus" aria-busy="true" />;
  if (!data) {
    return (
      <div className="page focus">
        <Head step={0} total={0} />
        <Empty title="Nothing yet">Your review arrives with the morning brief.</Empty>
      </div>
    );
  }

  const written = data.quiz.find((q) => q.type === 'written');
  const total = queue.length + (written ? 1 : 0);
  const sectionQs = data.sections.flatMap((s) => s.check ?? []);
  const answeredToday = sectionQs.filter((q) => typeof state.quiz[q.id] === 'number').length;

  // Finished
  if (step >= total) {
    const fixed = queue.filter((it) => state.quiz[it.key] === it.answer).length;
    return (
      <div className="page focus">
        <Head step={total} total={total} />
        <main style={{ flex: 1, paddingTop: 36, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h1 className="question">{queue.length ? `${fixed} of ${queue.length} put right` : 'All caught up'}</h1>
          <p className="feedback">
            {sectionQs.length ? `Today's Brief has ${sectionQs.length} section questions; you've answered ${answeredToday}. ` : ''}
            Anything you get wrong comes back here for the next week until you get it right.
          </p>
          {data.marked ? (
            <section className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span className="caption">Yesterday's written answer</span>
              <span className="h3 num">{data.marked.score} / 10</span>
              <p className="feedback" style={{ fontWeight: 600, color: 'var(--ink)' }}>
                {data.marked.q}
              </p>
              <p className="feedback">{data.marked.feedback}</p>
            </section>
          ) : null}
        </main>
        <div style={{ display: 'grid', gap: 10, paddingTop: 16 }}>
          <a className="btn primary block" href="#/brief">
            Back to the Brief
          </a>
          <a className="btn outline block" href="#/markets">
            Markets
          </a>
        </div>
      </div>
    );
  }

  // Review questions first, then the written one.
  if (step < queue.length) {
    const it = queue[step];
    const chosen = state.quiz[it.key];
    const answered = typeof chosen === 'number';
    return (
      <div className="page focus">
        <Head step={step + 1} total={total} />
        <main style={{ flex: 1, paddingTop: 32, display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <span className="caption" style={{ fontSize: 14 }}>
              Review · you missed this · {it.from}
            </span>
            <h1 className="question" style={{ fontSize: 22 }}>
              {it.q}
            </h1>
          </div>
          <div className="options">
            {it.options.map((o, k) => {
              const cls = !answered ? '' : k === it.answer ? ' right' : k === chosen ? ' wrong' : ' dim';
              return (
                <button type="button" key={k} className={`option${cls}`} disabled={answered} onClick={() => update((s) => ({ ...s, quiz: { ...s.quiz, [it.key]: k } }), `Review ${it.id}`)}>
                  <span>{o}</span>
                  {answered && k === it.answer ? (
                    <span style={{ color: 'var(--up)' }} aria-label="Correct answer">
                      <Icon.check />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          {answered ? (
            <p className="feedback" aria-live="polite">
              {chosen === it.answer ? <b className="ok">Right this time. </b> : <b className="no">Still not it. </b>}
              {it.explain}
            </p>
          ) : null}
        </main>
        <div style={{ paddingTop: 16 }}>
          <button type="button" className="btn primary block" disabled={!answered} onClick={() => setStep(step + 1)}>
            {step === total - 1 ? 'Finish' : 'Next'}
          </button>
        </div>
      </div>
    );
  }

  // Written question
  const w = written!;
  const saved = state.quiz[w.id];
  return (
    <div className="page focus">
      <Head step={step + 1} total={total} />
      <main style={{ flex: 1, paddingTop: 32, display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span className="caption" style={{ fontSize: 14 }}>
            Explain why · marked tomorrow
          </span>
          <h1 className="question" style={{ fontSize: 22 }}>
            {w.q}
          </h1>
        </div>
        <label className="sr-only" htmlFor="written">
          Your answer
        </label>
        <textarea
          id="written"
          className="answer"
          placeholder="A few sentences: what happens, and why."
          value={typeof saved === 'string' ? saved : draft}
          readOnly={typeof saved === 'string'}
          onChange={(e) => setDraft(e.target.value)}
        />
      </main>
      <div style={{ paddingTop: 16 }}>
        {typeof saved === 'string' ? (
          <button type="button" className="btn primary block" onClick={() => setStep(step + 1)}>
            Finish
          </button>
        ) : (
          <button
            type="button"
            className="btn primary block"
            disabled={draft.trim().length < 20}
            onClick={() => {
              update((s) => ({ ...s, quiz: { ...s.quiz, [w.id]: draft.trim() } }), `Written answer ${w.id}`);
              setStep(step + 1);
            }}
          >
            Submit answer
          </button>
        )}
      </div>
    </div>
  );
}

function Head({ step, total }: { step: number; total: number }) {
  return (
    <header className="focus-head">
      <a className="icon-btn" href="#/brief" aria-label="Close quiz">
        <Icon.close />
      </a>
      <div className="steps" role="img" aria-label={`Question ${step} of ${total}`}>
        {Array.from({ length: total }, (_, k) => (
          <span key={k} className={k < step ? 'on' : ''} />
        ))}
      </div>
      <span className="caption num" style={{ fontSize: 14 }}>
        {Math.min(step, total)} / {total}
      </span>
    </header>
  );
}

