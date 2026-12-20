import {
  LineChart,
  Line,
  BarChart,
  Bar,
  ResponsiveContainer,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
const date = (x) =>
  new Date(x * 86400000).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
export default function Trends({ data }) {
  const freq = data.frequency.slice(0, 5).map(([name, count]) => ({ name, count }));
  return (
    <section className="grid min-w-0 gap-5 md:grid-cols-2">
      <div className="td-card">
        <h2 className="font-serif text-2xl">Symptom severity</h2>
        <p className="mt-1 mb-4 text-sm text-slate-600">Your ratings from 1 to 5 over time</p>
        {data.trend.length ? (
          <>
            <ResponsiveContainer width="100%" height={215}>
              <LineChart data={data.trend} margin={{ left: -20, right: 18, top: 10 }}>
                <CartesianGrid vertical={false} stroke="#e8ede8" />
                <XAxis
                  dataKey="day"
                  type="number"
                  domain={['dataMin', 'dataMax']}
                  ticks={[...new Set(data.trend.map((x) => x.day))]}
                  minTickGap={26}
                  tickFormatter={date}
                  fontSize={11}
                />
                <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} fontSize={12} />
                <Tooltip labelFormatter={date} />
                <Line
                  type="linear"
                  dataKey="severity"
                  name="Severity"
                  stroke="#207456"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#207456' }}
                />
              </LineChart>
            </ResponsiveContainer>
            <details className="text-sm">
              <summary>View ratings</summary>
              {data.trend.map((r, i) => (
                <p key={i}>
                  {new Date(r.day * 86400000).toLocaleString()} · {r.severity}/5
                </p>
              ))}
            </details>
          </>
        ) : (
          <p className="rounded-xl bg-[#f5f7f1] p-6 text-sm">
            Choose a severity rating during a check-in to start your chart.
          </p>
        )}
      </div>
      <div className="td-card">
        <h2 className="font-serif text-2xl">Most logged symptoms</h2>
        <p className="mt-1 mb-4 text-sm text-slate-600">
          Number of check-ins mentioning each symptom
        </p>
        {freq.length ? (
          <>
            <ResponsiveContainer width="100%" height={215}>
              <BarChart data={freq} layout="vertical">
                <XAxis type="number" allowDecimals={false} fontSize={12} />
                <YAxis type="category" dataKey="name" width={90} fontSize={12} />
                <Tooltip />
                <Bar
                  dataKey="count"
                  name="Check-ins"
                  fill="#ba723d"
                  radius={[0, 6, 6, 0]}
                  maxBarSize={24}
                />
              </BarChart>
            </ResponsiveContainer>
            <details className="text-sm">
              <summary>View counts</summary>
              {data.frequency.map(([name, count]) => (
                <p key={name}>
                  {name} · {count}
                </p>
              ))}
            </details>
          </>
        ) : (
          <p className="rounded-xl bg-[#f5f7f1] p-6 text-sm">
            When we match a symptom, you’ll see its frequency here.
          </p>
        )}
      </div>
    </section>
  );
}
