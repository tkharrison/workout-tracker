'use client'

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { ExerciseSession } from '@workout-tracker/types'

interface ProgressChartProps {
  sessions: ExerciseSession[]
  metric: 'weight' | 'volume'
}

export function ProgressChart({ sessions, metric }: ProgressChartProps) {
  const data = sessions.map((s) => ({
    date: new Date(s.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    value: metric === 'weight' ? (s.max_weight_kg ?? 0) : s.total_volume,
  }))

  const label = metric === 'weight' ? 'Max Weight (kg)' : 'Volume (kg)'

  return (
    <div className="w-full h-48">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
          <XAxis
            dataKey="date"
            tick={{ fill: '#71717a', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            tick={{ fill: '#71717a', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#18181b',
              border: '1px solid #3f3f46',
              borderRadius: '8px',
              color: '#f4f4f5',
              fontSize: 13,
            }}
            formatter={(value: number | undefined) => [`${value ?? 0}`, label]}
            labelStyle={{ color: '#a1a1aa' }}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke="#6366f1"
            strokeWidth={2}
            dot={{ fill: '#6366f1', r: 3 }}
            activeDot={{ r: 5, fill: '#818cf8' }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
