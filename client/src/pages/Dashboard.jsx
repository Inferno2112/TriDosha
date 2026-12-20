import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Utensils, FolderHeart, BookOpen, Leaf } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import Trends from '../components/Trends';
import { apiCall } from '../utils/api';
import { getCurrentUser } from '../utils/storage';
export default function Dashboard() {
  const [data, setData] = useState(),
    [err, setErr] = useState('');
  useEffect(() => {
    const ctrl = new AbortController();
    apiCall('/analytics/summary', { signal: ctrl.signal })
      .then((res) => setData(res.data))
      .catch((e) => {
        if (!ctrl.signal.aborted) setErr(e.message);
      });
    return () => ctrl.abort();
  }, []);
  const name = getCurrentUser()?.name?.split(' ')[0] || 'there';
  const avg = data?.trend.length
    ? (data.trend.reduce((n, x) => n + x.severity, 0) / data.trend.length).toFixed(1) + '/5'
    : '—';
  return (
    <AppShell>
      <div className="td-page space-y-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="td-kicker">
              {new Date().toLocaleDateString(undefined, {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}
            </p>
            <h1 className="td-title mt-3 break-all">Hello, {name}</h1>
          </div>
          <Link className="font-semibold underline underline-offset-4" to="/history">
            View health history
          </Link>
        </div>
        <section className="relative overflow-hidden rounded-3xl bg-[#164635] p-7 text-white sm:p-9">
          <img
            src="/valley.svg"
            className="absolute inset-y-0 right-0 hidden h-full w-[35%] object-cover sm:block"
            alt=""
          />
          <div className="relative sm:w-[60%]">
            <h2 className="font-serif text-3xl">How are you feeling today?</h2>
            <p className="mt-3 mb-5 text-emerald-50">
              Record a symptom, answer a few questions and see your next steps.
            </p>
            <Link className="td-btn bg-[#ebefbd]! text-[#194d3b]!" to="/assessment">
              Start a check-in <ArrowRight size={17} />
            </Link>
          </div>
        </section>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            [Utensils, 'Plan meals', 'meals'],
            [FolderHeart, 'My reports', 'reports'],
            [Leaf, 'Explore your Prakriti', 'prakriti'],
            [BookOpen, 'Ask Charaka', 'chat'],
          ].map(([Icon, label, path]) => (
            <Link
              key={path}
              to={'/' + path}
              className="td-card text-sm font-semibold hover:border-emerald-600"
            >
              <Icon className="mb-3 text-[#68814b]" />
              {label}
            </Link>
          ))}
        </div>
        <h2 className="font-serif text-3xl">Your last 30 days</h2>
        {err ? (
          <p role="alert">{err}</p>
        ) : !data ? (
          <p role="status">Loading your journal…</p>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                ['Check-ins', data.balance.length],
                ['Distinct symptoms', data.frequency.length],
                ['Average severity', avg],
              ].map(([label, value]) => (
                <div className="td-card" key={label}>
                  <p className="text-sm text-slate-600">{label}</p>
                  <p className="mt-2 font-serif text-4xl">{value}</p>
                </div>
              ))}
            </div>
            <Trends data={data} />
            {data.balance.length > 0 && (
              <details className="td-card">
                <summary>Traditional dosha labels by check-in</summary>
                <p className="my-2 text-sm">
                  These are historical classifications, not clinical measurements.
                </p>
                {data.balance.map((x, i) => (
                  <p key={i}>
                    {new Date(x.date).toLocaleDateString()} · {x.dosha}
                  </p>
                ))}
              </details>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
