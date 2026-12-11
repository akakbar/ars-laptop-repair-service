/**
 * RepairsPage — Service Queue. Listing, filters, badges, quick actions.
 * PRD §6.3.1.
 */

import { useCallback, useEffect, useMemo, useState } from 'react'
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
import type { LicenseStatus, PaymentStatus, RepairJob, RepairStatus, ShopSettings } from '../types'
import {
  deleteJob,
  getAllJobsSorted,
  getJobBalance,
  getJobTotal,
  nextStatus,
  togglePayment,
  updateJob,
} from '../services/repairService'
import { DEFAULT_SETTINGS, getSettings } from '../services/settingsService'
import { getLicenseState, canCreateJobs } from '../services/licenseService'
import { formatINR, openWhatsApp, buildJobWhatsApp } from '../services/whatsappService'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'

const STATUSES: (RepairStatus | 'All')[] = ['All', 'Pending', 'Repaired', 'Return']
const PAYMENTS: (PaymentStatus | 'All')[] = ['All', 'Paid', 'Unpaid']

export default function RepairsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [jobs, setJobs] = useState<RepairJob[]>([])
  const [settings, setSettings] = useState<ShopSettings>(DEFAULT_SETTINGS)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(searchParams.get('search') ?? '')
  const [statusFilter, setStatusFilter] = useState<typeof STATUSES[number]>('All')
  const [paymentFilter, setPaymentFilter] =
    useState<typeof PAYMENTS[number]>('All')
  const [showFilters, setShowFilters] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<RepairJob | null>(null)
  const [licenseStatus, setLicenseStatus] = useState<LicenseStatus>('trial')

  const refresh = useCallback(async () => {
    try {
      const data = await getAllJobsSorted()
      setJobs(data)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load repair jobs.')
    }
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([getAllJobsSorted(), getSettings(), getLicenseState()])
      .then(([j, s, lic]) => {
        if (!active) return
        setJobs(j)
        setSettings(s)
        setLicenseStatus(lic.status)
      })
      .catch((err) => {
        if (!active) return
        toast.error(err instanceof Error ? err.message : 'Failed to load repair jobs.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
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

  const cycleStatus = async (job: RepairJob) => {
    const ns = nextStatus(job.status)
    try {
      await updateJob(job.id, { status: ns })
      toast.success(`Status → ${ns}`)
      await refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update status.')
    }
  }

  const flipPayment = async (job: RepairJob) => {
    const np = togglePayment(job.payment_status)
    try {
      await updateJob(job.id, { payment_status: np })
      toast.success(`Payment → ${np}`)
      await refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update payment.')
    }
  }

  const onDelete = async () => {
    if (!confirmDelete) return
    try {
      await deleteJob(confirmDelete.id)
      toast.success('Job deleted.')
      setConfirmDelete(null)
      await refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete job.')
    }
  }

  const canCreate = canCreateJobs(licenseStatus)

  if (loading) {
    return (
      <div className="page-loader">
        <div className="spinner" />
      </div>
    )
  }

  return (
    <div className="flex-col gap-lg">
      <div className="flex items-center justify-between flex-wrap gap-sm">
        <div>
          <h1 className="heading-2">Service Queue</h1>
          <p className="text-subtitle text-muted mt-2">
            {jobs.length} job{jobs.length === 1 ? '' : 's'} on record
          </p>
        </div>
        {canCreate ? (
          <a className="btn btn-primary" href="#/repairs/new">
            <Plus size={16} className="mr-2 inline" /> New Repair Job
          </a>
        ) : (
          <Button variant="ghost" disabled title="License expired or revoked">
            <Lock size={16} className="mr-2 inline" /> License required to create jobs
          </Button>
        )}
      </div>

      <Card variant="base" className="flex-col gap-md">
        <div className="flex items-center gap-sm flex-wrap">
          <div className="flex items-center gap-sm flex-1" style={{ minWidth: 'min(200px, 100%)' }}>
            <Search size={16} className="text-muted" />
            <Input
              fullWidth
              placeholder="Search client, job ID, device, serial, mobile…"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
          <Button
            variant="ghost"
            onClick={() => setShowFilters((v) => !v)}
          >
            <SlidersHorizontal size={15} className="mr-2 inline" /> Filters
          </Button>
        </div>

        {showFilters && (
          <div className="flex gap-3 mt-4 flex-wrap">
            <div className="field" style={{ flex: '1 1 140px' }}>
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
            <div className="field" style={{ flex: '1 1 140px' }}>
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
      </Card>

      {filtered.length === 0 ? (
        <Card variant="base" className="flex-col items-center justify-center py-12">
          <Inbox size={48} className="text-muted mb-4" />
          <h3 className="heading-4">No jobs found</h3>
          <p className="text-body-sm text-muted mt-2">
            {jobs.length === 0
              ? 'Create your first repair job to get started.'
              : 'Try adjusting your search or filters.'}
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-2 gap-lg">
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
              <Card variant="base" className="flex-col gap-sm" key={job.id}>
                <div className="flex justify-between items-start flex-wrap gap-sm">
                  <div>
                    <div className="text-micro-uppercase text-muted">{job.job_id}</div>
                    <div className="heading-5 mt-1">{job.client_name}</div>
                    <div className="text-body-sm text-muted mt-1">
                      {job.device_type} · {job.device_brand} {job.device_model}
                    </div>
                  </div>
                  <div className="flex-col gap-xs items-end">
                    <button
                      className={`badge badge-${statusVariant} cursor-pointer`}
                      onClick={() => cycleStatus(job)}
                      title="Click to cycle status"
                      style={{ cursor: 'pointer', border: 'none' }}
                    >
                      {job.status}
                    </button>
                    <button
                      className={`badge badge-${job.payment_status === 'Paid' ? 'green-soft' : 'orange'} cursor-pointer`}
                      onClick={() => flipPayment(job)}
                      title="Click to toggle payment"
                      style={{ cursor: 'pointer', border: 'none' }}
                    >
                      {job.payment_status}
                    </button>
                  </div>
                </div>

                <div className="text-body-md mt-2">{job.repair_issue}</div>
                <div className="text-xs text-stone mt-2">
                  📞 {job.mobile_number}
                  {job.job_products.length > 0 &&
                    ` · 🔧 ${job.job_products.length} part(s)`}
                </div>

                <div className="flex justify-between items-center flex-wrap gap-sm mt-4 pt-4" style={{ borderTop: '1px solid var(--color-hairline)' }}>
                  <div className="flex-col">
                    <strong className="text-body-md">{formatINR(total)}</strong>
                    {balance > 0 && (
                      <span className="text-accent-pink text-body-sm">
                        Balance: {formatINR(balance)}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-xs">
                    <a
                      className="btn btn-ghost"
                      style={{ padding: '8px' }}
                      href={`#/repairs/edit/${job.id}`}
                      title="Edit"
                    >
                      <Pencil size={14} />
                    </a>
                    <a
                      className="btn btn-ghost"
                      style={{ padding: '8px' }}
                      href={`#/invoice/${job.id}`}
                      title="Invoice"
                    >
                      <FileText size={14} />
                    </a>
                    <Button
                      variant="ghost"
                      style={{ padding: '8px' }}
                      title="Send WhatsApp"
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
                    </Button>
                    <Button
                      variant="ghost"
                      style={{ padding: '8px' }}
                      title="Delete"
                      onClick={() => setConfirmDelete(job)}
                    >
                      <Trash2 size={14} className="text-accent-pink" />
                    </Button>
                  </div>
                </div>
              </Card>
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
                <span className="font-mono font-bold">
                  {confirmDelete.job_id}
                </span>{' '}
                for {confirmDelete.client_name}. Any attached parts will be
                returned to inventory.
              </p>
            </div>
            <div className="modal__foot">
              <Button
                variant="ghost"
                onClick={() => setConfirmDelete(null)}
              >
                Cancel
              </Button>
              <Button variant="danger" onClick={onDelete}>
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
