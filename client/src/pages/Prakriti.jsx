import { useState, useEffect } from 'react';
import { AppShell } from '../components/AppShell';
import { apiCall } from '../utils/api';
export default function Prakriti() {
  const [questions, setQuestions] = useState([]),
    [answers, setAnswers] = useState([]),
    [result, setResult] = useState(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    const ctrl = new AbortController();
    apiCall('/prakriti/questions', { signal: ctrl.signal })
      .then(({ data }) => {
        setQuestions(data.questions);
        if (data.result?.takenAt) setResult(data.result);
      })
      .catch((e) => {
        if (!ctrl.signal.aborted) setError(e.message);
      });
    return () => ctrl.abort();
  }, []);
  async function choose(i) {
    const next = [...answers, i];
    if (next.length < questions.length) return setAnswers(next);
    setBusy(true);
    setError('');
    try {
      const { data } = await apiCall('/prakriti/submit', {
        method: 'POST',
        body: JSON.stringify({ answers: next }),
      });
      setResult(data.result);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const [title, ...options] = questions[answers.length] || [];
  return (
    <AppShell>
      <section className="mx-auto my-12 max-w-xl space-y-5 rounded-3xl border border-emerald-100 bg-white p-7 shadow-sm">
        <h1 className="text-3xl font-bold text-emerald-950">Explore your Prakriti</h1>
        <p>
          Choose the pattern that usually fits you. This draft quiz explores Ayurvedic traditions
          and awaits review. It has no diagnostic use.
        </p>
        {error && <p role="alert">{error}</p>}
        {result ? (
          <>
            <h2 className="text-xl font-semibold">{result.dominant || 'Mixed'} profile</h2>
            {['vata', 'pitta', 'kapha'].map((key, i) => (
              <label key={key} className="block capitalize">
                {key} · {['Movement', 'Transformation', 'Structure'][i]} · {result[key]}%
                <progress
                  className="block w-full accent-emerald-700"
                  max="100"
                  value={result[key]}
                />
              </label>
            ))}
            <button
              onClick={() => {
                setAnswers([]);
                setResult(null);
              }}
            >
              Retake quiz
            </button>
          </>
        ) : title ? (
          <>
            <h2 aria-live="polite">
              {answers.length + 1} / {questions.length} · {title}
            </h2>
            {options.map((x, i) => (
              <button
                className="block w-full rounded-xl border border-emerald-200 p-4 text-left hover:bg-emerald-50"
                disabled={busy}
                key={x}
                onClick={() => choose(i)}
              >
                {x}
              </button>
            ))}
            {answers.length > 0 && (
              <button disabled={busy} onClick={() => setAnswers(answers.slice(0, -1))}>
                ← Back
              </button>
            )}
          </>
        ) : (
          !error && 'Loading…'
        )}
      </section>
    </AppShell>
  );
}
