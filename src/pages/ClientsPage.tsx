/**
 * ClientsPage — auto-aggregated client directory (CRM). PRD §6.5.
 * Identity key: `{name_lower}_{mobile}`.
 */

import { useMemo, useState } from 'react'
import {
  Phone,
  ChevronDown,
  Users,
  Search,
} from 'lucide-react'
import WhatsAppIcon from '../components/icons/WhatsAppIcon'
import type { ClientAggregate, RepairJob } from '../types'
import { getAllJobsSorted, getJobTotal } from '../services/repairService'
import { getSettings } from '../services/storageService'
import { formatINR } from '../services/whatsappService'
import WhatsAppTemplates from '../components/WhatsAppTemplates'

function aggregate(jobs: RepairJob[]): ClientAggregate[] {
  const map = new Map<string, ClientAggregate>()
  for (const job of jobs) {
    const key = `${job.client_name.toLowerCase().trim()}_${job.mobile_number.trim()}`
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
  const jobs = useMemo(() => getAllJobsSorted(), [])
  const settings = useMemo(() => getSettings(), [])
  const clients = useMemo(() => aggregate(jobs), [jobs])
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)
  const [waJob, setWaJob] = useState<RepairJob | null>(null)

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

  return (
    <div className="flex-col" style={{ display: 'flex', gap: 18 }}>
      <div>
        <div className="page-title">Client Directory</div>
        <div className="page-subtitle">
          {clients.length} client{clients.length === 1 ? '' : 's'} · auto-aggregated from repair jobs
        </div>
      </div>

      <div className="card card--pad">
        <div className="flex items-center gap-2">
          <Search size={16} className="text-muted" />
          <input
            className="input"
            placeholder="Search by name or mobile…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state__icon">
              <Users />
            </div>
            <div className="fw-700">No clients yet</div>
            <div className="text-sm text-sec">
              Clients appear here automatically once you create repair jobs.
            </div>
          </div>
        </div>
      ) : (
        <div className="grid-2">
          {filtered.map((c) => {
            const key = `${c.name}_${c.mobile}`
            const isOpen = expanded === key
            return (
              <div className="card card--pad" key={key}>
                <div className="flex items-center gap-3">
                  <div
                    className="sidebar__brand-mark"
                    style={{
                      width: 44,
                      height: 44,
                      fontSize: 18,
                      borderRadius: 12,
                    }}
                    aria-hidden
                  >
                    {c.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1" style={{ minWidth: 0 }}>
                    <div className="fw-700">{c.name}</div>
                    <div className="text-xs text-sec font-mono">{c.mobile}</div>
                  </div>
                  <div className="text-right">
                    <div className="fw-800">{formatINR(c.totalRevenue)}</div>
                    <div className="text-xs text-sec">
                      {c.totalJobs} job{c.totalJobs === 1 ? '' : 's'}
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 mt-4">
                  <a
                    className="btn btn--ghost btn--sm flex-1"
                    href={`tel:${c.mobile}`}
                  >
                    <Phone size={14} /> Call
                  </a>
                  {c.jobs[0] && (
                    <button
                      className="btn btn--ghost btn--sm flex-1"
                      onClick={() => setWaJob(c.jobs[0]!)}
                    >
                      <WhatsAppIcon size={14} /> WhatsApp
                    </button>
                  )}
                  <button
                    className={`btn btn--sm ${isOpen ? 'btn--primary' : 'btn--ghost'}`}
                    onClick={() => setExpanded(isOpen ? null : key)}
                    aria-label="Toggle history"
                  >
                    <ChevronDown
                      size={14}
                      style={{
                        transform: isOpen ? 'rotate(180deg)' : 'none',
                        transition: 'transform 0.2s ease',
                      }}
                    />
                  </button>
                </div>

                {isOpen && (
                  <div className="mt-4" style={{ borderTop: '1px solid var(--color-border)', paddingTop: 12 }}>
                    {c.address && (
                      <div className="text-xs text-sec mb-2">
                        📍 {c.address}
                      </div>
                    )}
                    <div className="section-title">Repair History</div>
                    <div className="flex-col gap-2" style={{ display: 'flex' }}>
                      {[...c.jobs]
                        .sort(
                          (a, b) =>
                            new Date(b.created_at).getTime() -
                            new Date(a.created_at).getTime(),
                        )
                        .map((j) => (
                          <div
                            key={j.id}
                            className="flex items-center justify-between text-sm"
                            style={{
                              background: 'var(--color-surface-2)',
                              padding: '8px 12px',
                              borderRadius: 8,
                            }}
                          >
                            <div>
                              <div className="font-mono text-xs">{j.job_id}</div>
                              <div className="text-xs text-sec">
                                {new Date(j.created_at).toLocaleDateString(
                                  'en-IN',
                                )}{' '}
                                · {j.device_brand} {j.device_model}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="fw-700">
                                {formatINR(getJobTotal(j))}
                              </span>
                              <button
                                className="btn--icon btn--sm"
                                onClick={() => setWaJob(j)}
                                aria-label="WhatsApp this job"
                              >
                                <WhatsAppIcon size={13} />
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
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
