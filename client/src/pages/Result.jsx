import NextSteps from '../components/NextSteps';
import { useLocation, Link } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { getCurrentUser, getLatestResult } from '../utils/storage';
export default function Result() {
  const user = getCurrentUser();
  const { state } = useLocation();
  const item =
    (state?.owner === user?.id && state?.assessment) || getLatestResult(user?.id || user?.email);
  const safety = item?.triage;
  return (
    <AppShell>
      <section className="mx-auto max-w-3xl space-y-6 px-5 py-10 text-slate-800">
        <h1 className="text-3xl font-semibold text-emerald-950">Assessment summary</h1>
        {!safety ? (
          <p>No saved assessment in this session.</p>
        ) : (
          <>
            <section
              role="alert"
              className={
                'rounded-2xl p-6 ' +
                (safety.level === 'self_care' ? 'bg-emerald-50' : 'bg-red-100 text-red-950')
              }
            >
              <h2 className="text-xl font-semibold">
                {
                  {
                    emergency: 'Emergency',
                    see_doctor: 'Contact a doctor',
                    self_care: 'Self-care check',
                  }[safety.level]
                }
              </h2>
              <p>{safety.message}</p>
              {safety.level === 'emergency' && (
                <a className="font-bold underline" href="tel:112">
                  Call 112 in India
                </a>
              )}
            </section>
            <p className="break-words">
              {new Date(item.createdAt).toLocaleDateString()} ·{' '}
              {item.parsed.symptoms.join(', ') || item.matchedSymptom} ·{' '}
              {item.parsed.selfSeverity ? item.parsed.selfSeverity + '/5' : 'Unrated'}{' '}
              {item.parsed.durationDays != null && ' · ' + item.parsed.durationDays + ' days'}
            </p>
            {item.parsed.course && (
              <p>
                Symptom changes ·{' '}
                {
                  {
                    new: 'New or unsure',
                    same: 'Unchanged',
                    worse: 'Getting worse',
                    improving: 'Getting better',
                  }[item.parsed.course]
                }
              </p>
            )}
            <p className="text-sm text-slate-600">
              This journal cannot diagnose or treat illness. Consult a qualified doctor for medical
              advice.
            </p>
            {safety.level === 'self_care' && <NextSteps item={item} />}
            {safety.level === 'self_care' && (
              <>
                {item.recommendations?.sources?.length > 0 && (
                  <section className="space-y-4 rounded-2xl bg-white p-5">
                    <h2>Reviewed entries</h2>
                    {item.recommendations.remedies.map((r) => (
                      <details key={r.title}>
                        <summary>{r.title}</summary>
                        <p>{r.ingredients.join(', ')}</p>
                        <p>
                          {r.preparation} {r.frequency}
                        </p>
                        <p>Precautions · {r.contraindications.join(', ')}</p>
                      </details>
                    ))}
                    {item.recommendations.sources.map((url, i) => (
                      <a
                        className="mr-3 underline"
                        key={url}
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Source {i + 1}
                      </a>
                    ))}
                  </section>
                )}
                {item.patternAlert && <p>{item.patternAlert}</p>}
                {item.fallbackMessage && <p>{item.fallbackMessage}</p>}
                {item.ranking.map((x) => (
                  <details key={x.symptom} className="rounded-xl border bg-white p-4">
                    <summary className="cursor-pointer font-semibold capitalize">
                      {x.symptom} · {x.dosha} · Why this ranking?
                    </summary>
                    <p>
                      Rule-based wellness score {x.score}. {x.reasons.join(' · ')}
                    </p>
                  </details>
                ))}
                {item.routine.length > 0 && (
                  <section className="rounded-2xl bg-white p-6 shadow-sm">
                    <h2 className="text-xl font-semibold">Your daily schedule</h2>
                    <ol className="divide-y divide-emerald-100">
                      {item.routine.map((step) => (
                        <li className="flex flex-wrap gap-4 py-4" key={step.activity}>
                          <strong className="text-emerald-800">
                            {step.time} {step.details}
                          </strong>
                          {step.activity}
                        </li>
                      ))}
                    </ol>
                  </section>
                )}
              </>
            )}
            <button className="mr-6 underline print:hidden" onClick={() => window.print()}>
              Print summary
            </button>
          </>
        )}
        <Link
          className="inline-block rounded-xl bg-emerald-800 px-5 py-3 text-white print:hidden"
          to="/assessment"
        >
          New assessment
        </Link>
      </section>
    </AppShell>
  );
}
