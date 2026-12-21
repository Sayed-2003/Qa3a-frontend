import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { Empty } from '../components/Workspace'
export default function Trend({ points }) {
  if (!points.some((p) => p.approved || p.pending))
    return (
      <Empty icon="calendar" title="No activity in this period">
        Try a longer date range.
      </Empty>
    )
  return (
    <>
      <ResponsiveContainer width="100%" height={216}>
        <AreaChart data={points} margin={{ top: 16, right: 12 }}>
          <defs>
            <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#376dfb" stopOpacity=".32" />
              <stop offset="1" stopColor="#376dfb" stopOpacity=".02" />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} strokeDasharray="4 4" />
          <XAxis dataKey="date" tickFormatter={(v) => v.slice(5)} minTickGap={18} tickLine={false} />
          <YAxis width={28} allowDecimals={false} axisLine={false} tickLine={false} />
          <Tooltip />
          <Legend />
          <Area
            name="Approved"
            dataKey="approved"
            stroke="#2055ed"
            fill="url(#sky)"
            strokeWidth={3}
            animationDuration={500}
            isAnimationActive={!matchMedia('(prefers-reduced-motion:reduce)').matches}
          />
          <Area
            name="Pending"
            dataKey="pending"
            stroke="#a65a00"
            strokeDasharray="5 4"
            fill="none"
            strokeWidth={2}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
      <details>
        <summary>Daily totals by scheduled date</summary>
        {points.map((p) => (
          <p key={p.date}>
            {p.date} · {p.approved} approved · {p.pending} pending
          </p>
        ))}
      </details>
    </>
  )
}
