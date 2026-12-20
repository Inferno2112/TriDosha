import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { PageHeader } from '../components/PageHeader';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { getCurrentUser } from '../utils/storage';
import { getHealthHistory, getSnapshot } from '../utils/api';

function getSeverityBadge(score) {
  if (!score) return { label: 'Unrated', variant: 'primary' };
  if (score >= 4) return { label: `Severity ${score}/5`, variant: 'danger' };
  if (score === 3) return { label: `Severity ${score}/5`, variant: 'warning' };
  return { label: `Severity ${score || 1}/5`, variant: 'success' };
}

function History() {
  const navigate = useNavigate();
  const [cursor, setCursor] = useState(null);
  const [more, setMore] = useState(false);
  async function older() {
    setMore(true);
    setError('');
    try {
      const { data } = await getHealthHistory(cursor);
      setHistory((old) => [...old, ...data.history]);
      setCursor(data.nextCursor);
    } catch (e) {
      setError(e.message);
    } finally {
      setMore(false);
    }
  }
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [loadingSymptomId, setLoadingSymptomId] = useState('');

  useEffect(() => {
    let active = true;
    getHealthHistory()
      .then((res) => {
        if (active) {
          setCursor(res.data.nextCursor);
          setHistory(Array.isArray(res?.data?.history) ? res.data.history : []);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Failed to load health history.');
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleViewGuidance = async (entry) => {
    setLoadingSymptomId(entry._id);
    try {
      const res = await getSnapshot(entry.id);
      navigate('/result', {
        state: { assessment: res.data, owner: getCurrentUser()?.id },
      });
    } catch (err) {
      setError(err.message || 'Unable to load guidance for this symptom.');
    } finally {
      setLoadingSymptomId('');
    }
  };

  return (
    <AppShell>
      <PageHeader
        eyebrow="Your timeline"
        title="History"
        description="Your logged symptoms and preventive assessments stored in TriDosha AI."
      />
      <section className="mx-auto max-w-5xl space-y-6 px-6 py-8 lg:px-10">
        {error ? (
          <Alert variant="error" title="Could not load history" description={error} />
        ) : null}

        {isLoading ? (
          <div className="rounded-2xl border border-emerald-100/70 bg-white/80 p-10 text-center text-sm text-slate-500">
            Loading your health history...
          </div>
        ) : history.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-emerald-200 bg-white/70 px-6 py-16 text-center shadow-sm">
            <div
              aria-hidden="true"
              className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-6 w-6"
              >
                <path d="M3 12a9 9 0 1 0 3-6.7" />
                <path d="M3 4v5h5" />
                <path d="M12 7v5l3 2" />
              </svg>
            </div>
            <h2 className="mt-5 text-lg font-semibold text-slate-900">No history yet</h2>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              Complete a symptom assessment and your logged entries will appear here for long-term
              pattern tracking.
            </p>
            <button
              type="button"
              onClick={() => navigate('/assessment')}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700"
            >
              Start a symptom assessment
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-600">
                Showing <span className="font-semibold text-slate-900">{history.length}</span>{' '}
                recorded {history.length === 1 ? 'entry' : 'entries'}
              </p>
              <button
                type="button"
                onClick={() => navigate('/assessment')}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
              >
                + Log Symptom
              </button>
            </div>

            <div className="space-y-3">
              {history.map((item) => {
                const severity = getSeverityBadge(item.severityScore);
                return (
                  <div
                    key={item._id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-100/70 bg-white/90 p-5 shadow-sm sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="text-base font-semibold capitalize text-slate-900">
                          {item.parsed.symptoms.join(', ') || item.symptom}
                        </h3>
                        <Badge variant={severity.variant}>{severity.label}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {new Date(item.date).toLocaleString()} • Age: {item.ageGroup} • Lifestyle:{' '}
                        {item.lifestyle} • Activity: {item.activityLevel}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={loadingSymptomId === item._id}
                      onClick={() => handleViewGuidance(item)}
                      className="inline-flex shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition hover:border-emerald-300 hover:bg-emerald-50 disabled:opacity-60"
                    >
                      {loadingSymptomId === item._id ? 'Loading...' : 'View Guidance'}
                    </button>
                  </div>
                );
              })}
            </div>
            {cursor && (
              <button className="td-btn" disabled={more} onClick={older}>
                {more ? 'Loading…' : 'Show older check-ins'}
              </button>
            )}
          </div>
        )}
      </section>
    </AppShell>
  );
}

export default History;
