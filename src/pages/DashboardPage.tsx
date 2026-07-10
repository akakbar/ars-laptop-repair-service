/**
 * DashboardPage — greeting, KPIs, revenue chart, activity, stock alerts.
 * PRD §6.2.
 */

import { useMemo } from 'react'
import {
  CalendarClock,
  Clock,
  CheckCircle2,
  IndianRupee,
  Wrench,
} from 'lucide-react'
import KPICard from '../components/KPICard'
import RevenueChart from '../components/RevenueChart'
import ActivityTimeline from '../components/ActivityTimeline'
import StockAlerts from '../components/StockAlerts'
import { getAllJobsSorted, getJobBalance, getJobTotal } from '../services/repairService'
import { getAllProducts } from '../services/productService'
import { getSettings } from '../services/storageService'
import { formatINR } from '../services/whatsappService'

function greeting(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Good Morning'
  if (h < 17) return 'Good Afternoon'
  return 'Good Evening'
}

function isSameDay(iso: string, ref = new Date()): boolean {
  const d = new Date(iso)
  return (
    d.getFullYear() === ref.getFullYear() &&
    d.getMonth() === ref.getMonth() &&
    d.getDate() === ref.getDate()
  )
}

export default function DashboardPage() {
  const jobs = useMemo(() => getAllJobsSorted(), [])
  const products = useMemo(() => getAllProducts(), [])
  const settings = useMemo(() => getSettings(), [])

  const kpi = useMemo(() => {
    const totalToday = jobs.filter((j) => isSameDay(j.created_at)).length
    const pending = jobs.filter((j) => j.status === 'Pending').length
    const completedToday = jobs.filter(
      (j) => j.status === 'Repaired' && isSameDay(j.updated_at),
    ).length
    const unpaidBalance = jobs
      .filter((j) => j.payment_status === 'Unpaid')
      .reduce((sum, j) => sum + getJobBalance(j), 0)
    return { totalToday, pending, completedToday, unpaidBalance }
  }, [jobs])

  return (
    <div className="flex-col" style={{ display: 'flex', gap: 22 }}>
      <div>
        <div className="page-title">
          {greeting()}, {settings.owner_name || 'there'} 👋
        </div>
        <div className="page-subtitle">
          Here's what's happening at {settings.shop_name} today.
        </div>
      </div>

      <div className="kpi-grid">
        <KPICard
          label="Total Today"
          value={String(kpi.totalToday)}
          sub="new jobs today"
          icon={CalendarClock}
        />
        <KPICard
          label="Pending Repairs"
          value={String(kpi.pending)}
          sub="awaiting completion"
          icon={Clock}
          variant="warning"
        />
        <KPICard
          label="Completed Today"
          value={String(kpi.completedToday)}
          sub="marked repaired today"
          icon={CheckCircle2}
          variant="success"
        />
        <KPICard
          label="Unpaid Balance"
          value={formatINR(kpi.unpaidBalance)}
          sub="across unpaid jobs"
          icon={IndianRupee}
          variant="danger"
        />
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <RevenueChart jobs={jobs} />
        <StockAlerts products={products} />
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <ActivityTimeline jobs={jobs} />
        <div className="card card--pad">
          <div className="section-title">Quick Stats</div>
          <div className="flex-col gap-3">
            <StatRow
              icon={<Wrench size={16} />}
              label="Total Jobs"
              value={String(jobs.length)}
            />
            <StatRow
              label="Total Revenue"
              value={formatINR(
                jobs.reduce((s, j) => s + getJobTotal(j), 0),
              )}
            />
            <StatRow
              label="Inventory Items"
              value={String(products.length)}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

function StatRow({
  icon,
  label,
  value,
}: {
  icon?: React.ReactNode
  label: string
  value: string
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="flex items-center gap-2 text-sec text-sm">
        {icon}
        {label}
      </span>
      <span className="fw-700">{value}</span>
    </div>
  )
}
