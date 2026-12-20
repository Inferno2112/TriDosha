import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { PageHeader } from '../components/PageHeader';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { apiCall, API_BASE_URL, getAllSymptoms, submitSymptom } from '../utils/api';
import { getCurrentUser, saveLatestResult } from '../utils/storage';

const POPULAR_SYMPTOMS = [
  'cold',
  'cough',
  'headache',
  'seasonal fever',
  'viral fatigue',
  'sinus congestion',
  'acne',
  'dry skin',
];

function Assessment() {
  const navigate = useNavigate();
  const user = useMemo(() => getCurrentUser(), []);
  const userKey = user?.id || user?.email || 'default';

  const [symptoms, setSymptoms] = useState([]);
  const [form, setForm] = useState({
    symptom: '',
    course: 'new',
    duration_days: '',
    self_severity: '',
    wake_up_time: '07:00',
    sleep_time: '23:00',
    age_group: 'adult',
    lifestyle: 'working',
    activity_level: 'medium',
  });
  const [urgent, setUrgent] = useState(false);
  const [page, setPage] = useState(1);
  const [choices, setChoices] = useState([]);
  useEffect(() => {
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      if (!form.symptom.trim()) {
        setChoices([]);
        return;
      }
      try {
        const response = await fetch(
          API_BASE_URL + '/knowledge/symptoms?q=' + encodeURIComponent(form.symptom),
          { signal: ctrl.signal },
        );
        const result = await response.json();
        if (!ctrl.signal.aborted) setChoices(result.data.symptoms);
      } catch {
        if (!ctrl.signal.aborted) setChoices([]);
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [form.symptom]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getAllSymptoms()
      .then((res) => {
        if (active && Array.isArray(res?.data?.symptoms)) {
          setSymptoms(res.data.symptoms);
        }
      })
      .catch(() => {
        // Autocomplete is optional; form still submits freely.
      });
    return () => {
      active = false;
    };
  }, []);

  const quickPicks = useMemo(() => {
    if (symptoms.length === 0) return POPULAR_SYMPTOMS;
    return symptoms.slice(0, 10).map((item) => item.symptom);
  }, [symptoms]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmedSymptom = form.symptom.trim();
    if (!trimmedSymptom && !urgent) {
      setError('Please enter a symptom to analyze.');
      return;
    }

    if (page === 3 && form.wake_up_time === form.sleep_time) {
      setError('Choose different wake and sleep times.');
      return;
    }
    const data = {
      ...form,
      symptom: trimmedSymptom || 'Reported emergency',
      urgent,
      duration_days: form.duration_days || undefined,
      self_severity: form.self_severity || undefined,
    };
    setError('');
    setIsSubmitting(true);
    try {
      if (page < 3) {
        const { data: safety } = await apiCall('/assessments/screen', {
          method: 'POST',
          body: JSON.stringify(data),
        });
        if (
          safety.level !== 'emergency' &&
          (page === 1 || (safety.level === 'self_care' && data.course !== 'worse'))
        ) {
          setPage(page + 1);
          return;
        }
      }
      const response = await submitSymptom(data);
      const assessment = response?.data;
      saveLatestResult(userKey, assessment);
      navigate('/result', { state: { assessment, owner: user?.id } });
    } catch (err) {
      setError(err.message || 'Failed to analyze symptom. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppShell>
      <PageHeader
        eyebrow="Your health journal"
        title="Health check-in"
        description="Answer a few questions about your symptoms. Consult a doctor for diagnosis or treatment."
      />

      <section className="mx-auto max-w-4xl px-6 py-8 lg:px-10">
        <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-950">
          For chest pain, trouble breathing or a suspected emergency, seek urgent help now. In India
          call{' '}
          <a href="tel:112" className="font-bold underline">
            112
          </a>
          .
        </p>
        {error ? (
          <Alert
            variant="error"
            title="Could not complete assessment"
            description={error}
            className="mb-6"
          />
        ) : null}

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-emerald-100/70 bg-white/90 p-6 shadow-sm ring-1 ring-black/[0.02] backdrop-blur-sm md:p-8"
        >
          <p role="status" className="font-semibold text-emerald-800">
            Step {page} of 3 · {['Symptoms', 'Details', 'Schedule'][page - 1]}
          </p>
          {page === 1 && (
            <>
              {' '}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="symptom-input"
                    className="block text-sm font-semibold text-slate-900"
                  >
                    What symptoms are you noticing?
                  </label>
                  {symptoms.length > 0 ? (
                    <Badge variant="success">{symptoms.length} search terms</Badge>
                  ) : null}
                </div>
                <input
                  id="symptom-input"
                  name="symptom"
                  type="text"
                  maxLength={300}
                  list="tridosha-symptoms"
                  value={form.symptom}
                  onChange={handleChange}
                  placeholder="e.g. cold, cough, headache, acne, fatigue"
                  required={!urgent}
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
                <datalist id="tridosha-symptoms">
                  {symptoms.map((entry) => (
                    <option key={entry.symptom} value={entry.symptom} />
                  ))}
                </datalist>

                <div className="mt-3 flex flex-wrap gap-2">
                  {quickPicks.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, symptom: item }))}
                      className={
                        'rounded-full px-3 py-1 text-xs font-medium capitalize transition ' +
                        (form.symptom.toLowerCase() === item.toLowerCase()
                          ? 'bg-emerald-600 text-white'
                          : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100')
                      }
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
              <label className="flex items-start gap-3 rounded-xl border border-amber-200 p-4 text-sm">
                <input
                  type="checkbox"
                  checked={urgent}
                  onChange={(e) => setUrgent(e.target.checked)}
                  className="mt-1"
                />
                I am having chest pain, struggling to breathe, fainting or experiencing another
                emergency.
              </label>
              {urgent && (
                <p role="alert" className="rounded-xl bg-red-100 p-4 font-semibold text-red-950">
                  Seek emergency help now. In India{' '}
                  <a className="underline" href="tel:112">
                    call 112
                  </a>
                  . Do not wait for this check-in.
                </p>
              )}
              {choices.length > 0 && (
                <div className="flex flex-wrap gap-3">
                  Did you mean{' '}
                  {choices.map((c) => (
                    <button
                      type="button"
                      className="text-emerald-800 underline"
                      key={c.symptom}
                      onClick={() =>
                        setForm({
                          ...form,

                          symptom: c.symptom,
                        })
                      }
                    >
                      {c.symptom} · {Math.round(c.confidence * 100)}%
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
          {page === 3 && (
            <>
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="wake-up-time"
                    className="block text-sm font-semibold text-slate-900"
                  >
                    Wake-up Time
                  </label>
                  <input
                    id="wake-up-time"
                    name="wake_up_time"
                    type="time"
                    value={form.wake_up_time}
                    onChange={handleChange}
                    required
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="sleep-time"
                    className="block text-sm font-semibold text-slate-900"
                  >
                    Sleep Time
                  </label>
                  <input
                    id="sleep-time"
                    name="sleep_time"
                    type="time"
                    value={form.sleep_time}
                    onChange={handleChange}
                    required
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </div>
              </div>
              <p>Sleep times after midnight count toward the next day.</p>
            </>
          )}
          {page === 2 && (
            <>
              <label className="block font-semibold">
                How have your symptoms changed?
                <select
                  className="td-field mt-2"
                  name="course"
                  value={form.course}
                  onChange={handleChange}
                >
                  <option value="new">Just started or unsure</option>
                  <option value="improving">Getting better</option>
                  <option value="same">About the same</option>
                  <option value="worse">Getting worse</option>
                </select>
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label>
                  Duration in days (optional)
                  <input
                    className="block rounded-xl border p-3"
                    type="number"
                    min="0"
                    max="365"
                    name="duration_days"
                    value={form.duration_days}
                    onChange={handleChange}
                  />
                </label>
                <label>
                  Severity
                  <select
                    className="block rounded-xl border p-3"
                    name="self_severity"
                    value={form.self_severity}
                    onChange={handleChange}
                  >
                    <option value="">Unrated</option>
                    {[1, 2, 3, 4, 5].map((x) => (
                      <option key={x} value={x}>
                        {x} / 5
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="grid gap-5 md:grid-cols-3">
                <div>
                  <label htmlFor="age-group" className="block text-sm font-semibold text-slate-900">
                    Age Group
                  </label>
                  <select
                    id="age-group"
                    name="age_group"
                    value={form.age_group}
                    onChange={handleChange}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  >
                    <option value="young">Young</option>
                    <option value="adult">Adult</option>
                    <option value="elderly">Elderly</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="lifestyle" className="block text-sm font-semibold text-slate-900">
                    Lifestyle
                  </label>
                  <select
                    id="lifestyle"
                    name="lifestyle"
                    value={form.lifestyle}
                    onChange={handleChange}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  >
                    <option value="student">Student</option>
                    <option value="working">Working</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="activity-level"
                    className="block text-sm font-semibold text-slate-900"
                  >
                    Activity Level
                  </label>
                  <select
                    id="activity-level"
                    name="activity_level"
                    value={form.activity_level}
                    onChange={handleChange}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>
            </>
          )}
          {page > 1 && (
            <button type="button" onClick={() => setPage(page - 1)}>
              ← Back
            </button>
          )}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
            <p className="text-xs text-slate-500">
              Each assessment logs your entry to health history and detects 30-day symptom patterns.
            </p>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {urgent
                ? 'Save emergency check-in'
                : page < 3
                  ? 'Continue'
                  : isSubmitting
                    ? 'Saving…'
                    : 'View assessment'}
            </button>
          </div>
        </form>
      </section>
    </AppShell>
  );
}

export default Assessment;
