import { useState, useEffect } from 'react';
import { apiCall } from '../utils/api';
export default function Trends() {
  const [data, setData] = useState();
  useEffect(() => {
    const ctrl = new AbortController();
    apiCall('/analytics/summary', { signal: ctrl.signal })
      .then(({ data }) => setData(data))
      .catch(() => {
        if (!ctrl.signal.aborted) setData(null);
      });
    return () => ctrl.abort();
  }, []);
  if (!data)
    return <p role="status">{data === null ? 'Trends unavailable.' : 'Loading trends…'}</p>;
  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-semibold">Last 30 days</h2>
      {!data.frequency.length && <p>Matched symptoms will appear here after a check-in.</p>}
      {data.frequency.slice(0, 5).map(([name, count]) => (
        <label key={name} className="flex flex-wrap justify-between gap-2 capitalize">
          {name} · {count}
          <progress className="accent-emerald-700" value={count} max={data.frequency[0][1]} />
        </label>
      ))}
      {data.trend.length > 0 && (
        <>
          <h3>Reported severity · oldest to newest</h3>
          <div className="flex h-24 items-end gap-2 overflow-x-auto">
            {data.trend.map(({ day, severity }, i) => (
              <span
                key={i}
                aria-label={new Date(day * 86400000).toLocaleDateString() + ' severity ' + severity}
                title={new Date(day * 86400000).toLocaleDateString()}
                className="min-w-6 rounded-t bg-emerald-700 text-center text-xs text-white"
                style={{ height: severity * 20 + '%' }}
              >
                {severity}
              </span>
            ))}
          </div>
        </>
      )}
      {data.balance.length > 0 && (
        <details>
          <summary>Dosha history</summary>
          {data.balance.map((x, i) => (
            <p key={i}>
              {new Date(x.date).toLocaleDateString()} · {x.dosha}
            </p>
          ))}
        </details>
      )}
    </section>
  );
}
