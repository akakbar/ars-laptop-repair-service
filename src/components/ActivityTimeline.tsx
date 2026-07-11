/**
 * ActivityTimeline — recent job activity feed (PRD DASH-04).
 */

import { useMemo } from 'react'
import { Wrench, CheckCircle2, RotateCcw, Plus } from 'lucide-react'
import type { RepairJob } from '../types'
import { Card } from './ui/Card'

interface ActivityTimelineProps {
  jobs: RepairJob[]
  limit?: number
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const min = Math.floor(diff / 60000)
  if (min < 1) return 'just now'
  if (min < 60) return `${min}m ago`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${hr}h ago`
  const day = Math.floor(hr / 24)
  if (day < 30) return `${day}d ago`
  return new Date(iso).toLocaleDateString('en-IN')
}

export default function ActivityTimeline({
  jobs,
  limit = 6,
}: ActivityTimelineProps) {
  const items = useMemo(() => {
    return [...jobs]
      .sort(
        (a, b) =>
          new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
      )
      .slice(0, limit)
  }, [jobs, limit])

  if (items.length === 0) {
    return (
      <Card variant="base" className="flex-col">
        <div className="heading-5 text-muted mb-md">Recent Activity</div>
        <div className="text-steel text-body-sm py-sm">
          No activity yet.
        </div>
      </Card>
    )
  }

  return (
    <Card variant="base" className="flex-col">
      <div className="heading-5 text-muted mb-md">Recent Activity</div>
      <div className="flex-col gap-md">
        {items.map((job) => {
          const created = new Date(job.created_at)
          const updated = new Date(job.updated_at)
          const justCreated = updated.getTime() - created.getTime() < 60_000
          const Icon =
            job.status === 'Repaired'
              ? CheckCircle2
              : job.status === 'Return'
                ? RotateCcw
                : justCreated
                  ? Plus
                  : Wrench
          const verb = justCreated
            ? 'created'
            : job.status === 'Repaired'
              ? 'marked repaired'
              : job.status === 'Return'
                ? 'returned'
                : 'updated'
          return (
            <div className="flex gap-sm" key={job.id}>
              <div className="text-brand-green-dark" style={{ marginTop: '2px' }}>
                <Icon size={18} />
              </div>
              <div className="flex-col flex-1">
                <div className="text-body-sm-medium text-ink">
                  <span className="text-code-md text-steel mr-xs">{job.job_id}</span>
                  {job.client_name} — {verb}
                </div>
                <div className="text-xs text-steel mt-1">
                  {job.device_brand} {job.device_model} · {timeAgo(job.updated_at)}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </Card>
  )
}
