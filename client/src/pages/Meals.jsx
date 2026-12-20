import { useEffect, useState } from 'react';
import { AppShell } from '../components/AppShell';
import { apiCall } from '../utils/api';
import { Link } from 'react-router-dom';
import { Sunrise, Sun, Apple, Moon } from 'lucide-react';
const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const meals = [
  ['breakfast', Sunrise],
  ['lunch', Sun],
  ['snack', Apple],
  ['dinner', Moon],
];
export default function Meals() {
  const [plan, setPlan] = useState(),
    [style, setStyle] = useState('Vegetarian'),
    [avoid, setAvoid] = useState([]),
    [day, setDay] = useState((new Date().getDay() + 6) % 7),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  useEffect(() => {
    const ctrl = new AbortController();
    apiCall('/meals', { signal: ctrl.signal })
      .then(({ data }) => {
        setPlan(data);
        if (data) {
          setStyle(data.style);
          setAvoid(data.avoid);
        }
      })
      .catch((e) => {
        if (!ctrl.signal.aborted) setError(e.message);
      });
    return () => ctrl.abort();
  }, []);
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { data } = await apiCall('/meals', {
        method: 'PUT',
        body: JSON.stringify({ style, avoid, seed: plan ? (plan.seed + 1) % 10000 : 0 }),
      });
      setPlan(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const changed = plan && (plan.style !== style || plan.avoid.join() !== avoid.join());
  return (
    <AppShell>
      <div className="td-page space-y-6">
        <p className="td-kicker">Food & routine</p>
        <h1 className="td-title">Plan your week</h1>
        <p className="max-w-2xl">
          Choose your food preferences for seven days of Indian meal ideas. Save the plan to your
          account and switch days to see each menu.
        </p>
        <form onSubmit={save} className="td-card grid! gap-5 sm:grid-cols-2">
          <label className="font-semibold">
            Eating preference
            <select
              className="td-field mt-2"
              value={style}
              onChange={(e) => setStyle(e.target.value)}
            >
              {['Vegetarian', 'Plant-based', 'Include eggs', 'Include chicken'].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <fieldset>
            <legend className="mb-3 font-semibold">Leave out</legend>
            <div className="flex flex-wrap gap-4">
              {['Dairy', 'Wheat', 'Soy', 'Peanuts'].map((x) => (
                <label key={x}>
                  <input
                    className="accent-emerald-800"
                    type="checkbox"
                    checked={avoid.includes(x)}
                    onChange={() =>
                      setAvoid(avoid.includes(x) ? avoid.filter((y) => y !== x) : [...avoid, x])
                    }
                  />{' '}
                  {x}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <button className="td-btn" disabled={busy || plan === undefined}>
              {busy
                ? 'Saving…'
                : plan
                  ? changed
                    ? 'Update my plan'
                    : 'Create a different week'
                  : 'Create my meal plan'}
            </button>
          </div>
        </form>
        {error && <p role="alert">{error}</p>}
        {changed ? (
          <p role="status">Update your plan to apply these preferences.</p>
        ) : (
          plan && (
            <section className="td-card space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-3xl">{days[day]}</h2>
                <span role="status" className="text-sm text-emerald-800">
                  Saved · {plan.style}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {days.map((x, i) => (
                  <button
                    key={x}
                    aria-label={x}
                    aria-pressed={day === i}
                    className={
                      'rounded-full px-3 py-2 text-sm ' +
                      (day === i ? 'bg-[#194d3b] text-white' : 'bg-[#eff3e8]')
                    }
                    onClick={() => setDay(i)}
                  >
                    {x.slice(0, 3)}
                  </button>
                ))}
              </div>
              {meals.map(([key, Icon]) => (
                <div key={key} className="flex items-start gap-4 border-t border-slate-100 pt-4">
                  <Icon className="mt-1 shrink-0 text-[#987033]" />
                  <div>
                    <h3 className="text-sm font-semibold capitalize text-[#587149]">{key}</h3>
                    <p className="mt-1">{plan.days[day][key]}</p>
                  </div>
                </div>
              ))}
            </section>
          )
        )}
        <p className="text-sm leading-6 text-slate-600">
          General meal ideas inspired by{' '}
          <a
            href="https://www.who.int/news-room/fact-sheets/detail/healthy-diet"
            className="underline"
          >
            WHO dietary guidance
          </a>
          . Check ingredients and cross-contact for allergies. Consult a doctor or registered
          dietitian for a medical diet or specific nutritional needs.
        </p>
        <Link
          className="font-semibold underline"
          to="/chat"
          state={{ prompt: 'What does the Charaka Samhita say about food in CS 1.5.3?' }}
        >
          Read about food in the Charaka Samhita →
        </Link>
      </div>
    </AppShell>
  );
}
