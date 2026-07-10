/**
 * RepairsPage — Service Queue. Listing, filters, badges, quick actions.
 * PRD §6.3.1.
 */

import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Plus,
  SlidersHorizontal,
  Pencil,
  FileText,
  Trash2,
  Search,
  Inbox,
  Lock,
} from 'lucide-react'
import WhatsAppIcon from '../components/icons/WhatsAppIcon'
import toast from 'react-hot-toast'
import type { PaymentStatus, RepairJob, RepairStatus } from '../types'
import {
  deleteJob,
  getAllJobsSorted,
  getJobBalance,
  getJobTotal,
  nextStatus,
  togglePayment,
  updateJob,
} from '../services/repairService'
import { getSettings } from '../services/storageService'
import { getLicenseState, canCreateJobs } from '../services/licenseService'
import type { LicenseStatus } from '../types'
import { formatINR, openWhatsApp, buildJobWhatsApp } from '../services/whatsappService'

const STATUSES: (RepairStatus | 'All')[] = ['All', 'Pending', 'Repaired', 'Return']
const PAYMENTS: (PaymentStatus | 'All')[] = ['All', 'Paid', 'Unpaid']

export default function RepairsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [jobs, setJobs] = useState<RepairJob[]>(() => getAllJobsSorted())
  const [search, setSearch] = useState(searchParams.get('search') ?? '')
  const [statusFilter, setStatusFilter] = useState<typeof STATUSES[number]>('All')
  const [paymentFilter, setPaymentFilter] =
    useState<typeof PAYMENTS[number]>('All')
  const [showFilters, setShowFilters] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<RepairJob | null>(null)
  const [licenseStatus, setLicenseStatus] = useState<LicenseStatus>('trial')

  const refresh = () => setJobs(getAllJobsSorted())

  useEffect(() => {
    getLicenseState().then((s) => setLicenseStatus(s.status))
  }, [])

  // Reflect ?search= query param changes (e.g. from dashboard global search).
  useEffect(() => {
    setSearch(searchParams.get('search') ?? '')
  }, [searchParams])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return jobs.filter((j) => {
      if (statusFilter !== 'All' && j.status !== statusFilter) return false
      if (paymentFilter !== 'All' && j.payment_status !== paymentFilter)
        return false
      if (!q) return true
      const hay = [
        j.job_id,
        j.client_name,
        j.mobile_number,
        j.device_type,
        j.device_brand,
        j.device_model,
        j.serial_number ?? '',
      ]
        .join(' ')
        .toLowerCase()
      return hay.includes(q)
    })
  }, [jobs, search, statusFilter, paymentFilter])

  const onSearchChange = (v: string) => {
    setSearch(v)
    setSearchParams(v ? { search: v } : {}, { replace: true })
  }

  const cycleStatus = (job: RepairJob) => {
    const ns = nextStatus(job.status)
    updateJob(job.id, { status: ns })
    toast.success(`Status → ${ns}`)
    refresh()
  }

  const flipPayment = (job: RepairJob) => {
    const np = togglePayment(job.payment_status)
    updateJob(job.id, { payment_status: np })
    toast.success(`Payment → ${np}`)
    refresh()
  }

  const onDelete = () => {
    if (!confirmDelete) return
    deleteJob(confirmDelete.id)
    toast.success('Job deleted.')
    setConfirmDelete(null)
    refresh()
  }

  const settings = getSettings()
  const canCreate = canCreateJobs(licenseStatus)

  return (
    <div className="flex-col" style={{ display: 'flex', gap: 18 }}>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <div className="page-title">Service Queue</div>
          <div className="page-subtitle">
            {jobs.length} job{jobs.length === 1 ? '' : 's'} on record
          </div>
        </div>
        {canCreate ? (
          <a className="btn btn--primary" href="#/repairs/new">
            <Plus size={16} /> New Repair Job
          </a>
        ) : (
          <button className="btn btn--ghost" disabled title="License expired or revoked">
            <Lock size={16} /> License required to create jobs
          </button>
        )}
      </div>

      <div className="card card--pad">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-1" style={{ minWidth: 220 }}>
            <Search size={16} className="text-muted" />
            <input
              className="input"
              placeholder="Search client, job ID, device, serial, mobile…"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
          <button
            className="btn btn--ghost btn--sm"
            onClick={() => setShowFilters((v) => !v)}
          >
            <SlidersHorizontal size={15} /> Filters
          </button>
        </div>

        {showFilters && (
          <div className="flex gap-3 mt-4 flex-wrap">
            <div className="field" style={{ minWidth: 160 }}>
              <label className="text-xs">Status</label>
              <select
                className="select"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as typeof STATUSES[number])
                }
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="field" style={{ minWidth: 160 }}>
              <label className="text-xs">Payment</label>
              <select
                className="select"
                value={paymentFilter}
                onChange={(e) =>
                  setPaymentFilter(e.target.value as typeof PAYMENTS[number])
                }
              >
                {PAYMENTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state__icon">
              <Inbox />
            </div>
            <div className="fw-700">No jobs found</div>
            <div className="text-sm text-sec">
              {jobs.length === 0
                ? 'Create your first repair job to get started.'
                : 'Try adjusting your search or filters.'}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid-2">
          {filtered.map((job) => {
            const total = getJobTotal(job)
            const balance = getJobBalance(job)
            const statusVariant =
              job.status === 'Repaired'
                ? 'success'
                : job.status === 'Return'
                  ? 'danger'
                  : 'warning'
            return (
              <div className="job-card" key={job.id}>
                <div className="job-card__head">
                  <div>
                    <div className="job-card__id">{job.job_id}</div>
                    <div className="job-card__client">{job.client_name}</div>
                    <div className="job-card__device">
                      {job.device_type} · {job.device_brand} {job.device_model}
                    </div>
                  </div>
                  <div className="flex-col gap-2 items-end" style={{ display: 'flex' }}>
                    <button
                      className={`badge badge--${statusVariant} badge--clickable`}
                      onClick={() => cycleStatus(job)}
                      title="Click to cycle status"
                    >
                      {job.status}
                    </button>
                    <button
                      className={`badge badge--${job.payment_status === 'Paid' ? 'success' : 'danger'} badge--clickable`}
                      onClick={() => flipPayment(job)}
                      title="Click to toggle payment"
                    >
                      {job.payment_status}
                    </button>
                  </div>
                </div>

                <div className="job-card__issue">{job.repair_issue}</div>
                <div className="text-xs text-sec">
                  📞 {job.mobile_number}
                  {job.job_products.length > 0 &&
                    ` · 🔧 ${job.job_products.length} part(s)`}
                </div>

                <div className="job-card__foot">
                  <div className="job-card__amount">
                    <strong>{formatINR(total)}</strong>
                    {balance > 0 && (
                      <span style={{ color: 'var(--color-danger)' }}>
                        Balance: {formatINR(balance)}
                      </span>
                    )}
                  </div>
                  <div className="job-card__actions">
                    <a
                      className="btn--icon btn--sm"
                      href={`#/repairs/edit/${job.id}`}
                      title="Edit"
                      aria-label={`Edit ${job.job_id}`}
                    >
                      <Pencil size={14} />
                    </a>
                    <a
                      className="btn--icon btn--sm"
                      href={`#/invoice/${job.id}`}
                      title="Invoice"
                      aria-label={`Invoice ${job.job_id}`}
                    >
                      <FileText size={14} />
                    </a>
                    <button
                      className="btn--icon btn--sm"
                      title="Send WhatsApp"
                      aria-label={`WhatsApp ${job.client_name}`}
                      onClick={() =>
                        openWhatsApp(
                          buildJobWhatsApp(
                            'intake',
                            {
                              shopName: settings.shop_name,
                              shopContact: settings.shop_contact,
                              ownerName: settings.owner_name,
                            },
                            job,
                          ),
                        )
                      }
                    >
                      <WhatsAppIcon size={14} />
                    </button>
                    <button
                      className="btn--icon btn--danger btn--sm"
                      title="Delete"
                      aria-label={`Delete ${job.job_id}`}
                      onClick={() => setConfirmDelete(job)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {confirmDelete && (
        <div
          className="modal-backdrop"
          onClick={() => setConfirmDelete(null)}
        >
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal__head">
              <h3>Delete Job?</h3>
            </div>
            <div className="modal__body">
              <p className="text-sm">
                This will permanently delete{' '}
                <span className="font-mono fw-700">
                  {confirmDelete.job_id}
                </span>{' '}
                for {confirmDelete.client_name}. Any attached parts will be
                returned to inventory.
              </p>
            </div>
            <div className="modal__foot">
              <button
                className="btn btn--ghost"
                onClick={() => setConfirmDelete(null)}
              >
                Cancel
              </button>
              <button className="btn btn--danger" onClick={onDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
