import { Icon } from './ui';
import type { CheckQuestion } from './lib/types';

/**
 * Three cause-and-effect questions after a Brief section. Tap an answer to see
 * whether it's right and the causal chain behind it. Answers are saved with
 * the day's state, so wrong ones come back in the Quiz tab's review.
 */
export default function SectionCheck({
  questions,
  section,
  answers,
  onAnswer,
}: {
  questions: CheckQuestion[];
  section: string;
  answers: Record<string, number | string>;
  onAnswer?: (id: string, choice: number) => void;
}) {
  const done = questions.filter((q) => typeof answers[q.id] === 'number');
  const right = done.filter((q) => answers[q.id] === q.answer).length;

  return (
    <aside className="check" aria-label={`Questions on ${section}`}>
      <div className="check-head">
        <h3>Check yourself</h3>
        <span className="check-score num">{done.length ? `${right} / ${done.length} right` : `${questions.length} questions`}</span>
      </div>
      {questions.map((q, n) => {
        const chosen = answers[q.id];
        const answered = typeof chosen === 'number';
        return (
          <div className="check-q" key={q.id}>
            <p className="check-stem">
              <span className="check-n num">{n + 1}</span>
              {q.q}
            </p>
            <div className="options">
              {q.options.map((o, k) => {
                const cls = !answered ? '' : k === q.answer ? ' right' : k === chosen ? ' wrong' : ' dim';
                return (
                  <button type="button" key={k} className={`option small${cls}`} disabled={answered || !onAnswer} onClick={() => onAnswer?.(q.id, k)}>
                    <span>{o}</span>
                    {answered && k === q.answer ? (
                      <span style={{ color: 'var(--up)', flex: 'none' }} aria-label="Correct answer">
                        <Icon.check />
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
            {answered ? (
              <p className="feedback check-explain" aria-live="polite">
                {chosen === q.answer ? <b className="ok">Right. </b> : <b className="no">Not quite. </b>}
                {q.explain}
              </p>
            ) : null}
          </div>
        );
      })}
    </aside>
  );
}
