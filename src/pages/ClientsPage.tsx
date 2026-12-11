/**
 * ClientsPage — auto-aggregated client directory (CRM). PRD §6.5.
 * Identity key: `{name_lower}_{mobile}`.
 */

import { useEffect, useMemo, useState } from 'react'
import {
  Phone,
  ChevronDown,
  Users,
  Search,
} from 'lucide-react'
import toast from 'react-hot-toast'
import WhatsAppIcon from '../components/icons/WhatsAppIcon'
import type { ClientAggregate, RepairJob, ShopSettings } from '../types'
import { getAllJobsSorted, getJobTotal } from '../services/repairService'
import { DEFAULT_SETTINGS, getSettings } from '../services/settingsService'
import { formatINR, normalizePhone } from '../services/whatsappService'
import WhatsAppTemplates from '../components/WhatsAppTemplates'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'

function aggregate(jobs: RepairJob[]): ClientAggregate[] {
  const map = new Map<string, ClientAggregate>()
  for (const job of jobs) {
    const phoneKey = normalizePhone(job.mobile_number) || job.mobile_number.trim()
    const key = `${job.client_name.toLowerCase().trim()}_${phoneKey}`
    const existing = map.get(key)
    if (existing) {
      existing.jobs.push(job)
      existing.totalJobs += 1
      existing.totalRevenue += getJobTotal(job)
      if (job.address && !existing.address) existing.address = job.address
    } else {
      map.set(key, {
        name: job.client_name,
        mobile: job.mobile_number,
        address: job.address,
        totalJobs: 1,
        totalRevenue: getJobTotal(job),
        jobs: [job],
      })
    }
  }
  return Array.from(map.values()).sort(
    (a, b) => b.totalRevenue - a.totalRevenue,
  )
}

export default function ClientsPage() {
  const [jobs, setJobs] = useState<RepairJob[]>([])
  const [settings, setSettings] = useState<ShopSettings>(DEFAULT_SETTINGS)
  const [loading, setLoading] = useState(true)
  const clients = useMemo(() => aggregate(jobs), [jobs])
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)
  const [waJob, setWaJob] = useState<RepairJob | null>(null)

  useEffect(() => {
    let active = true
    Promise.all([getAllJobsSorted(), getSettings()])
      .then(([j, s]) => {
        if (!active) return
        setJobs(j)
        setSettings(s)
      })
      .catch((err) => {
        if (!active) return
        toast.error(err instanceof Error ? err.message : 'Failed to load clients.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return clients
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || c.mobile.includes(q),
    )
  }, [clients, query])

  const ctx = {
    shopName: settings.shop_name,
    shopContact: settings.shop_contact,
    ownerName: settings.owner_name,
  }

  if (loading) {
    return (
      <div className="page-loader">
        <div className="spinner" />
      </div>
    )
  }

  return (
    <div className="flex-col gap-lg">
      <div>
        <h1 className="heading-2">Client Directory</h1>
        <p className="text-subtitle text-muted mt-2">
          {clients.length} client{clients.length === 1 ? '' : 's'} · auto-aggregated from repair jobs
        </p>
      </div>

      <Card variant="base" className="flex-col gap-md">
        <div className="flex items-center gap-sm">
          <Search size={16} className="text-muted" />
          <Input
            fullWidth
            placeholder="Search by name or mobile…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card variant="base" className="flex-col items-center justify-center py-12">
          <Users size={48} className="text-muted mb-4" />
          <h3 className="heading-4">No clients yet</h3>
          <p className="text-body-sm text-muted mt-2">
            Clients appear here automatically once you create repair jobs.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-2 gap-lg">
          {filtered.map((c) => {
            const key = `${c.name}_${c.mobile}`
            const isOpen = expanded === key
            return (
              <Card variant="base" className="flex-col" key={key}>
                <div className="flex items-center gap-md">
                  <div
                    className="flex items-center justify-center font-bold"
                    style={{
                      width: 44,
                      height: 44,
                      fontSize: 18,
                      borderRadius: 'var(--rounded-md)',
                      backgroundColor: 'var(--color-brand-green)',
                      color: 'var(--color-brand-teal-deep)'
                    }}
                    aria-hidden
                  >
                    {c.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1" style={{ minWidth: 0 }}>
                    <div className="heading-5" style={{ overflowWrap: 'anywhere' }}>{c.name}</div>
                    <div className="text-xs text-muted font-mono mt-1">{c.mobile}</div>
                  </div>
                  <div className="flex-col items-end">
                    <div className="text-button-md">{formatINR(c.totalRevenue)}</div>
                    <div className="text-xs text-muted mt-1">
                      {c.totalJobs} job{c.totalJobs === 1 ? '' : 's'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-sm mt-4">
                  <a
                    className="btn btn-ghost flex-1 justify-center"
                    href={`tel:${c.mobile}`}
                  >
                    <Phone size={14} className="mr-2 inline" /> Call
                  </a>
                  {c.jobs[0] && (
                    <Button
                      variant="ghost"
                      className="flex-1 justify-center"
                      onClick={() => setWaJob(c.jobs[0]!)}
                    >
                      <WhatsAppIcon size={14} className="mr-2 inline" /> WhatsApp
                    </Button>
                  )}
                  <Button
                    variant={isOpen ? 'primary' : 'ghost'}
                    onClick={() => setExpanded(isOpen ? null : key)}
                    aria-label="Toggle history"
                    style={{ padding: '8px 12px' }}
                  >
                    <ChevronDown
                      size={14}
                      style={{
                        transform: isOpen ? 'rotate(180deg)' : 'none',
                        transition: 'transform 0.2s ease',
                      }}
                    />
                  </Button>
                </div>

                {isOpen && (
                  <div className="mt-4" style={{ borderTop: '1px solid var(--color-hairline)', paddingTop: 16 }}>
                    {c.address && (
                      <div className="text-xs text-muted mb-4">
                        📍 {c.address}
                      </div>
                    )}
                    <h4 className="heading-5 mb-4">Repair History</h4>
                    <div className="flex-col gap-sm">
                      {[...c.jobs]
                        .sort(
                          (a, b) =>
                            new Date(b.created_at).getTime() -
                            new Date(a.created_at).getTime(),
                        )
                        .map((j) => (
                          <div
                            key={j.id}
                            className="flex items-center justify-between flex-wrap gap-sm text-body-sm"
                            style={{
                              background: 'var(--color-surface)',
                              padding: '12px 16px',
                              borderRadius: 'var(--rounded-md)',
                              border: '1px solid var(--color-hairline-soft)',
                            }}
                          >
                            <div style={{ minWidth: 0 }}>
                              <div className="font-mono text-micro-uppercase text-muted">{j.job_id}</div>
                              <div className="text-xs text-muted mt-1">
                                {new Date(j.created_at).toLocaleDateString(
                                  'en-IN',
                                )}{' '}
                                · {j.device_brand} {j.device_model}
                              </div>
                            </div>
                            <div className="flex items-center gap-sm">
                              <span className="text-button-md">
                                {formatINR(getJobTotal(j))}
                              </span>
                              <Button
                                variant="ghost"
                                style={{ padding: '6px' }}
                                onClick={() => setWaJob(j)}
                                aria-label="WhatsApp this job"
                              >
                                <WhatsAppIcon size={13} />
                              </Button>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}

      {waJob && (
        <WhatsAppTemplates
          job={waJob}
          ctx={ctx}
          onClose={() => setWaJob(null)}
        />
      )}
    </div>
  )
}
