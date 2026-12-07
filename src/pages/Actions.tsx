import { Back, Empty } from '../ui';
import { longDate } from '../lib/data';
import { useActionsState, type ActionRecord, type ActionStatus } from '../lib/state';

const GROUPS: { id: ActionStatus; title: string; empty: string }[] = [
  { id: 'later', title: 'Saved for later', empty: 'Nothing saved. Tap “Later” on an action to keep it here.' },
  { id: 'done', title: 'Done', empty: 'Nothing done yet. Tap “Done” when you act on one.' },
  { id: 'skip', title: 'Not for me', empty: '' },
];
const AREA: Record<string, string> = { super: 'Super', investing: 'Shares & ETFs', everyday: 'Everyday money' };

export default function Actions() {
  const [log, update] = useActionsState();
  const entries = Object.entries(log.actions).sort((a, b) => (a[1].at < b[1].at ? 1 : -1));
  const done = entries.filter(([, r]) => r.status === 'done');
  const work = done.filter(([, r]) => r.kind === 'work').length;

  const setStatus = (id: string, r: ActionRecord, status: ActionStatus) =>
    update((s) => ({ ...s, actions: { ...s.actions, [id]: { ...r, status, at: new Date().toISOString() } } }), `Action ${id}: ${status}`);

  return (
    <div className="page">
      <Back to="#/more" label="More" />
      <h1 className="large-title" style={{ marginTop: 8 }}>
        Actions
      </h1>
      <p className="lede">
        {done.length
          ? `${done.length} done so far: ${work} at work, ${done.length - work} with your own money.`
          : 'Every briefing ends each topic with a “So what”. What you save or do shows up here.'}
      </p>
      {!entries.length ? <Empty title="No actions yet">Open today's Brief and tap Done, Later or Not for me on an action.</Empty> : null}
      {entries.length
        ? GROUPS.map((g) => {
            const list = entries.filter(([, r]) => r.status === g.id);
            if (!list.length && g.id === 'skip') return null;
            return (
              <section key={g.id}>
                <h2 className="group-title">
                  {g.title} · {list.length}
                </h2>
                {list.length ? (
                  <div className="list">
                    {list.map(([id, r]) => (
                      <div className="row" key={id} style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
                        <a href={`#/more/archive/${r.date}`} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <span className="title" style={{ fontWeight: 600, lineHeight: 1.35 }}>
                            {r.title}
                          </span>
                          <span className="sub">
                            {r.kind === 'work' ? 'Work' : `Personal · ${AREA[r.area ?? ''] ?? 'Money'}`} · {r.section} · {longDate(r.date)}
                          </span>
                        </a>
                        {g.id === 'later' ? (
                          <span style={{ display: 'flex', gap: 6 }}>
                            <button type="button" className="btn primary pill" onClick={() => setStatus(id, r, 'done')}>
                              Mark done
                            </button>
                            <button type="button" className="btn outline pill" onClick={() => setStatus(id, r, 'skip')}>
                              Drop it
                            </button>
                          </span>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="footnote">{g.empty}</p>
                )}
              </section>
            );
          })
        : null}
    </div>
  );
}
