import { useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AppShell } from '../components/AppShell'
import { PageHeader } from '../components/PageHeader'
import { Alert } from '../components/Alert'
import { Badge } from '../components/Badge'
import { getRecommendationBySymptom } from '../utils/api'
import { getCurrentUser, getLatestResult, saveLatestResult } from '../utils/storage'

const DOSHAS = [
  {
    name: 'Vata',
    glyph: '◐',
    accent: 'bg-sky-500',
    bar: 'bg-sky-500',
    description:
      'Air & ether. Governs movement, breath, and nervous system activity.',
  },
  {
    name: 'Pitta',
    glyph: '◉',
    accent: 'bg-amber-500',
    bar: 'bg-amber-500',
    description:
      'Fire & water. Governs digestion, metabolism, and transformation.',
  },
  {
    name: 'Kapha',
    glyph: '◎',
    accent: 'bg-emerald-600',
    bar: 'bg-emerald-600',
    description:
      'Earth & water. Governs structure, stability, and immunity.',
  },
]

function normalizeAssessment(raw) {
  if (!raw) return null
  if (raw.recommendations && typeof raw.recommendations === 'object' && !Array.isArray(raw.recommendations)) {
    return {
      matchedSymptom: raw.matchedSymptom || '',
      dosha: raw.dosha || 'general',
      recommendations: {
        remedies: raw.recommendations.remedies || [],
        diet: raw.recommendations.diet || { eat: [], avoid: [] },
        lifestyle: raw.recommendations.lifestyle || [],
        yoga: raw.recommendations.yoga || [],
      },
      routine: Array.isArray(raw.routine) ? raw.routine : [],
      patternAlert: raw.patternAlert || '',
      historyCount: raw.historyCount ?? null,
      personalization: raw.personalization || {},
      fallbackMessage: raw.fallbackMessage || '',
    }
  }

  // Shape from GET /api/recommendations/:symptom
  return {
    matchedSymptom: raw.matchedSymptom || '',
    dosha: raw.dosha || 'general',
    recommendations: {
      remedies: raw.remedies || [],
      diet: raw.diet || { eat: [], avoid: [] },
      lifestyle: raw.lifestyle || [],
      yoga: raw.yoga || [],
    },
    routine: [],
    patternAlert: '',
    historyCount: null,
    personalization: raw.personalization || {},
    fallbackMessage: raw.fallbackMessage || '',
  }
}

function Result() {
  const navigate = useNavigate()
  const location = useLocation()
  const user = useMemo(() => getCurrentUser(), [])
  const userKey = user?.id || user?.email || 'default'

  const [assessment, setAssessment] = useState(() => {
    const fromState = location.state?.assessment
    if (fromState) return normalizeAssessment(fromState)
    return normalizeAssessment(getLatestResult(userKey))
  })
  const [lookupTerm, setLookupTerm] = useState('')
  const [isLookingUp, setIsLookingUp] = useState(false)
  const [lookupError, setLookupError] = useState('')

  const handleLookup = async (event) => {
    event.preventDefault()
    const trimmed = lookupTerm.trim()
    if (!trimmed) return

    setLookupError('')
    setIsLookingUp(true)
    try {
      const res = await getRecommendationBySymptom(trimmed)
      const normalized = normalizeAssessment(res?.data?.recommendations)
      setAssessment(normalized)
      saveLatestResult(userKey, normalized)
    } catch (err) {
      setLookupError(err.message || 'Could not fetch symptom recommendations.')
    } finally {
      setIsLookingUp(false)
    }
  }

  const activeDosha = (assessment?.dosha || '').toLowerCase()

  return (
    <AppShell>
      <PageHeader
        eyebrow="Your dosha snapshot"
        title="Result"
        description={
          assessment?.matchedSymptom
            ? `Preventive Ayurvedic guidance for "${assessment.matchedSymptom}".`
            : 'Your latest assessment summary and quick symptom lookup.'
        }
      />
      <section className="mx-auto max-w-5xl space-y-8 px-6 py-8 lg:px-10">
        <form
          onSubmit={handleLookup}
          className="flex flex-col gap-3 rounded-2xl border border-emerald-100/70 bg-white/85 p-4 shadow-sm sm:flex-row sm:items-center"
        >
          <input
            type="text"
            value={lookupTerm}
            onChange={(e) => setLookupTerm(e.target.value)}
            placeholder="Quick lookup any symptom (e.g. cold, migraine, acidity)..."
            className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isLookingUp}
              className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {isLookingUp ? 'Looking up...' : 'Quick Lookup'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/assessment')}
              className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              New Assessment
            </button>
          </div>
        </form>

        {lookupError ? (
          <Alert variant="error" title="Lookup failed" description={lookupError} />
        ) : null}

        {assessment?.patternAlert ? (
          <Alert
            variant="warning"
            title="Recurring Symptom Pattern Detected"
            description={assessment.patternAlert}
          />
        ) : null}

        {assessment?.fallbackMessage ? (
          <Alert
            variant="info"
            title="General Guidance"
            description={assessment.fallbackMessage}
          />
        ) : null}

        <div className="grid gap-6 md:grid-cols-3">
          {DOSHAS.map((dosha) => {
            const isActive = activeDosha === dosha.name.toLowerCase()
            return (
              <article
                key={dosha.name}
                className={
                  'rounded-2xl border bg-white/85 p-6 shadow-sm ring-1 backdrop-blur-sm transition ' +
                  (isActive
                    ? 'border-emerald-400 ring-emerald-200 shadow-md'
                    : 'border-emerald-100/70 ring-black/[0.02]')
                }
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${dosha.accent} text-white`}
                    aria-hidden="true"
                  >
                    {dosha.glyph}
                  </span>
                  <span
                    className={
                      'text-[11px] font-semibold uppercase tracking-wider ' +
                      (isActive ? 'text-emerald-700' : 'text-slate-400')
                    }
                  >
                    {assessment
                      ? isActive
                        ? 'Primary Focus'
                        : 'Secondary'
                      : 'Unmeasured'}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-semibold tracking-tight text-slate-900">
                  {dosha.name}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-500">
                  {dosha.description}
                </p>
                <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all ${dosha.bar} ${
                      assessment ? (isActive ? 'w-[82%]' : 'w-[30%]') : 'w-0'
                    }`}
                  />
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  {assessment
                    ? isActive
                      ? `Elevated in current "${assessment.matchedSymptom}" assessment.`
                      : 'Balanced relative to primary signal.'
                    : 'Complete an assessment to see your balance.'}
                </p>
              </article>
            )
          })}
        </div>

        {!assessment ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-emerald-200 bg-white/70 px-6 py-12 text-center">
            <h2 className="text-lg font-semibold text-slate-900">No assessment yet</h2>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              Complete a symptom & routine assessment to view your dosha focus, remedies,
              dietary guidance, and personalized daily timeline.
            </p>
            <button
              type="button"
              onClick={() => navigate('/assessment')}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700"
            >
              Begin an assessment
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-100/70 bg-white/90 px-6 py-4 shadow-sm">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-medium text-slate-500">Matched Symptom:</span>
                <span className="text-base font-bold capitalize text-slate-900">
                  {assessment.matchedSymptom}
                </span>
                <Badge variant="success">Dosha: {assessment.dosha}</Badge>
                {typeof assessment.historyCount === 'number' ? (
                  <Badge variant="primary">
                    30-day occurrences: {assessment.historyCount}
                  </Badge>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2">
                {assessment.personalization?.ageAdjusted ? (
                  <Badge variant="default">Age-adjusted</Badge>
                ) : null}
                {assessment.personalization?.lifestyleAdjusted ? (
                  <Badge variant="default">Lifestyle-adjusted</Badge>
                ) : null}
                {assessment.personalization?.activityAdjusted ? (
                  <Badge variant="default">Activity-adjusted</Badge>
                ) : null}
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-emerald-100/70 bg-white/90 p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">Ayurvedic Remedies</h2>
                <div className="mt-4 space-y-3">
                  {assessment.recommendations.remedies.map((remedy, idx) => (
                    <div
                      key={`${remedy.title}-${idx}`}
                      className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4"
                    >
                      <p className="font-semibold text-emerald-950">{remedy.title}</p>
                      <p className="mt-1 text-sm text-emerald-900/90">{remedy.howToUse}</p>
                      {remedy.recipe ? (
                        <p className="mt-2 rounded-lg bg-white/80 px-3 py-2 text-xs text-slate-700">
                          <span className="font-semibold">Recipe:</span> {remedy.recipe}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-100/70 bg-white/90 p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">Diet Guidance</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl bg-emerald-50/70 p-4">
                    <h3 className="text-sm font-semibold text-emerald-900">Favor (Eat)</h3>
                    <ul className="mt-2 space-y-1.5 text-sm text-emerald-950">
                      {(assessment.recommendations.diet?.eat || []).map((item) => (
                        <li key={item} className="flex gap-2">
                          <span className="text-emerald-600">✓</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-xl bg-amber-50/80 p-4">
                    <h3 className="text-sm font-semibold text-amber-900">Limit (Avoid)</h3>
                    <ul className="mt-2 space-y-1.5 text-sm text-amber-950">
                      {(assessment.recommendations.diet?.avoid || []).map((item) => (
                        <li key={item} className="flex gap-2">
                          <span className="text-amber-600">✕</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-emerald-100/70 bg-white/90 p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">Lifestyle Practices</h2>
                <ul className="mt-4 space-y-2 text-sm text-slate-700">
                  {assessment.recommendations.lifestyle.map((item, idx) => (
                    <li
                      key={`${item}-${idx}`}
                      className="flex items-start gap-2.5 rounded-xl bg-slate-50 px-3.5 py-2.5"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-emerald-100/70 bg-white/90 p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">Yoga & Breathwork</h2>
                <ul className="mt-4 space-y-2 text-sm text-slate-700">
                  {assessment.recommendations.yoga.map((item, idx) => (
                    <li
                      key={`${item}-${idx}`}
                      className="flex items-start gap-2.5 rounded-xl bg-slate-50 px-3.5 py-2.5"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {assessment.routine.length > 0 ? (
              <div className="rounded-2xl border border-emerald-100/70 bg-white/90 p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">
                  Personalized Daily Routine
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Generated from your wake-up time, sleep schedule, and profile.
                </p>
                <div className="mt-4 divide-y divide-slate-100">
                  {assessment.routine.map((step, idx) => (
                    <div
                      key={`${step.time}-${step.activity}-${idx}`}
                      className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:gap-5"
                    >
                      <span className="inline-flex w-fit shrink-0 rounded-lg bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
                        {step.time}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{step.activity}</p>
                        <p className="text-xs text-slate-600">{step.details}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </section>
    </AppShell>
  )
}

export default Result
