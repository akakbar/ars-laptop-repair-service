import { useMemo, useState, useEffect } from 'react'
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
import { getSettings } from '../services/settingsService'
import { formatINR } from '../services/whatsappService'
import type { RepairJob, Product, ShopSettings } from '../types'

import { Card } from '../components/ui/Card'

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
  const [jobs, setJobs] = useState<RepairJob[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [settings, setSettings] = useState<ShopSettings | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const [j, p, s] = await Promise.all([
        getAllJobsSorted(),
        getAllProducts(),
        getSettings()
      ])
      setJobs(j)
      setProducts(p)
      setSettings(s)
      setLoading(false)
    }
    load()
  }, [])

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

  if (loading || !settings) return <div>Loading...</div>

  return (
    <div className="flex-col gap-lg">
      <div>
        <h1 className="heading-2">
          {greeting()}, {settings.owner_name || 'there'} 👋
        </h1>
        <p className="text-subtitle text-muted mt-2">
          Here's what's happening at {settings.shop_name} today.
        </p>
      </div>

      <div className="grid grid-cols-4 gap-md">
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

      <div className="grid grid-cols-2 gap-lg items-start">
        <RevenueChart jobs={jobs} />
        <StockAlerts products={products} />
      </div>

      <div className="grid grid-cols-2 gap-lg items-start">
        <ActivityTimeline jobs={jobs} />
        <Card variant="base">
          <h3 className="heading-5 mb-4">Quick Stats</h3>
          <div className="flex-col gap-sm mt-4">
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
        </Card>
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
      <span className="flex items-center gap-xs text-muted text-body-sm">
        {icon}
        {label}
      </span>
      <span style={{ fontWeight: 600 }}>{value}</span>
    </div>
  )
}
