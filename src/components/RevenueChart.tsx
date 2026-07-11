/**
 * RevenueChart — pure-CSS bar chart of job revenue over the last N days
 * (PRD DASH-03). No charting dependency; uses CSS variables for theming.
 */

import { useMemo } from 'react'
import type { RepairJob } from '../types'
import { getJobTotal } from '../services/repairService'
import { formatINR } from '../services/whatsappService'
import { Card } from './ui/Card'

interface RevenueChartProps {
  jobs: RepairJob[]
  days?: number
}

function startOfDay(d: Date): Date {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

function toLocalISODate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const date = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${date}`
}

export default function RevenueChart({ jobs, days = 7 }: RevenueChartProps) {
  const buckets = useMemo(() => {
    const today = startOfDay(new Date())
    const map = new Map<string, { label: string; total: number }>()
    // Initialize last N days (oldest → newest).
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today)
      d.setDate(d.getDate() - i)
      const key = toLocalISODate(d)
      map.set(key, {
        label: d.toLocaleDateString('en-IN', {
          weekday: 'short',
          day: 'numeric',
        }),
        total: 0,
      })
    }
    for (const job of jobs) {
      const key = toLocalISODate(new Date(job.created_at))
      const b = map.get(key)
      if (b) b.total += getJobTotal(job)
    }
    return Array.from(map.values())
  }, [jobs, days])

  const max = Math.max(1, ...buckets.map((b) => b.total))
  const total = buckets.reduce((s, b) => s + b.total, 0)

  return (
    <Card variant="base" className="flex-col">
      <div className="flex flex-wrap items-center justify-between gap-sm mb-md">
        <div>
          <div className="heading-5 text-muted mb-xs">
            Revenue
          </div>
          <div className="heading-4 font-bold">
            {formatINR(total)}
          </div>
        </div>
        <div className="text-body-sm text-steel">Last {days} days</div>
      </div>
      <div className="chart">
        {buckets.map((b, i) => {
          const pct = Math.round((b.total / max) * 100)
          return (
            <div className="chart__bar" key={i}>
              <div
                className="chart__bar-fill"
                style={{ height: `${Math.max(pct, b.total > 0 ? 6 : 2)}%` }}
                data-value={formatINR(b.total)}
              />
              <div className="chart__bar-label">{b.label}</div>
            </div>
          )
        })}
      </div>
    </Card>
  )
}
