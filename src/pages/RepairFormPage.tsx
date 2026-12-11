/**
 * RepairFormPage — create / edit a repair job. Multi-section form with a
 * live ledger summary and a ProductPicker. PRD §6.3.2.
 */

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  User,
  Laptop,
  Stethoscope,
  Calculator,
  Calendar,
  RotateCcw,
  Save,
  ArrowLeft,
} from 'lucide-react'
import toast from 'react-hot-toast'
import type {
  DeviceType,
  JobProduct,
  LicenseStatus,
  PaymentStatus,
  Product,
  RepairStatus,
} from '../types'
import { createJob, getJob, updateJob } from '../services/repairService'
import { getAllProducts } from '../services/productService'
import ProductPicker from '../components/ProductPicker'
import {
  canCreateJobs,
  getLicenseState,
} from '../services/licenseService'
import { formatINR } from '../services/whatsappService'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'

type DeviceOption = 'Laptop' | 'Desktop' | 'Custom'

interface FormState {
  client_name: string
  mobile_number: string
  address: string
  device_option: DeviceOption
  device_type: string
  device_brand: string
  device_model: string
  serial_number: string
  repair_issue: string
  repair_notes: string
  status: RepairStatus
  payment_status: PaymentStatus
  repair_charge: number
  advance_paid: number
  customDateOn: boolean
  customDate: string
  job_products: JobProduct[]
}

function toLocalDateInput(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function localDateToISO(ymd: string): string {
  const [y, m, day] = ymd.split('-').map(Number)
  if (!y || !m || !day) return new Date().toISOString()
  const now = new Date()
  return new Date(y, m - 1, day, now.getHours(), now.getMinutes(), now.getSeconds()).toISOString()
}

function formatReadableDate(ymd: string): string {
  const [y, m, day] = ymd.split('-').map(Number)
  if (!y || !m || !day) return ymd
  return new Date(y, m - 1, day).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

const EMPTY: FormState = {
  client_name: '',
  mobile_number: '',
  address: '',
  device_option: 'Laptop',
  device_type: 'Laptop',
  device_brand: '',
  device_model: '',
  serial_number: '',
  repair_issue: '',
  repair_notes: '',
  status: 'Pending',
  payment_status: 'Unpaid',
  repair_charge: 0,
  advance_paid: 0,
  customDateOn: false,
  customDate: toLocalDateInput(),
  job_products: [],
}

export default function RepairFormPage() {
  const { id } = useParams<{ id?: string }>()
  const navigate = useNavigate()
  const isEdit = Boolean(id)

  const [form, setForm] = useState<FormState>(EMPTY)
  const [products, setProducts] = useState<Product[]>([])
  const [loadingJob, setLoadingJob] = useState(Boolean(id))
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [licenseStatus, setLicenseStatus] = useState<LicenseStatus>('trial')
  const [licenseChecked, setLicenseChecked] = useState(false)
  const dateInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let active = true
    Promise.all([getLicenseState(), getAllProducts()])
      .then(([s, prods]) => {
        if (!active) return
        setLicenseStatus(s.status)
        setProducts(prods)
        setLicenseChecked(true)
      })
      .catch((err) => {
        if (!active) return
        toast.error(err instanceof Error ? err.message : 'Failed to load form data.')
        setLicenseChecked(true)
      })
    return () => {
      active = false
    }
  }, [])

  // Load existing job in edit mode (or reset when navigating back to /new).
  useEffect(() => {
    if (!id) {
      setForm({ ...EMPTY, customDate: toLocalDateInput() })
      setErrors({})
      setLoadingJob(false)
      return
    }
    let active = true
    setLoadingJob(true)
    getJob(id)
      .then((job) => {
        if (!active) return
        if (!job) {
          toast.error('Job not found.')
          navigate('/repairs')
          return
        }
        const isCustom =
          job.device_type !== 'Laptop' && job.device_type !== 'Desktop'
        setForm({
          client_name: job.client_name,
          mobile_number: job.mobile_number,
          address: job.address ?? '',
          device_option: isCustom ? 'Custom' : (job.device_type as DeviceOption),
          device_type: job.device_type,
          device_brand: job.device_brand,
          device_model: job.device_model,
          serial_number: job.serial_number ?? '',
          repair_issue: job.repair_issue,
          repair_notes: job.repair_notes ?? '',
          status: job.status,
          payment_status: job.payment_status,
          repair_charge: job.repair_charge,
          advance_paid: job.advance_paid,
          customDateOn: false,
          customDate: toLocalDateInput(new Date(job.created_at)),
          job_products: job.job_products,
        })
      })
      .catch((err) => {
        if (!active) return
        toast.error(err instanceof Error ? err.message : 'Failed to load job.')
        navigate('/repairs')
      })
      .finally(() => {
        if (active) setLoadingJob(false)
      })
    return () => {
      active = false
    }
  }, [id, navigate])

  const set = <K extends keyof FormState>(key: K, val: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: val }))

  // Parts total + grand total for the live ledger.
  const partsTotal = form.job_products.reduce(
    (s, p) => s + p.price * p.quantity,
    0,
  )
  const grandTotal = form.repair_charge + partsTotal
  const balanceDue = grandTotal - form.advance_paid

  const validate = (): boolean => {
    const e: Record<string, string> = {}
    if (!form.client_name.trim()) e.client_name = 'Customer name is required.'
    if (!form.mobile_number.trim()) e.mobile_number = 'Mobile number is required.'
    if (!form.device_brand.trim()) e.device_brand = 'Brand is required.'
    if (!form.device_model.trim()) e.device_model = 'Model is required.'
    if (!form.repair_issue.trim()) e.repair_issue = 'Repair issue is required.'
    if (form.device_option === 'Custom' && !form.device_type.trim())
      e.device_type = 'Specify a custom device type.'
    if (form.customDateOn && !form.customDate)
      e.customDate = 'Select a valid intake date.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!validate()) {
      toast.error('Please fill all required fields.')
      return
    }

    // Block creation when license doesn't allow it.
    if (!isEdit && !canCreateJobs(licenseStatus)) {
      toast.error('License expired — activate a license to create jobs.')
      return
    }

    const device_type: DeviceType =
      form.device_option === 'Custom'
        ? form.device_type.trim()
        : form.device_option

    const payload = {
      client_name: form.client_name.trim(),
      mobile_number: form.mobile_number.trim(),
      address: form.address.trim() || undefined,
      device_type,
      device_brand: form.device_brand.trim(),
      device_model: form.device_model.trim(),
      serial_number: form.serial_number.trim() || undefined,
      repair_issue: form.repair_issue.trim(),
      repair_notes: form.repair_notes.trim() || undefined,
      status: form.status,
      payment_status: form.payment_status,
      repair_charge: Number(form.repair_charge) || 0,
      advance_paid: Number(form.advance_paid) || 0,
      job_products: form.job_products,
      customCreatedAt: form.customDateOn
        ? localDateToISO(form.customDate)
        : undefined,
    }

    setSaving(true)
    try {
      if (isEdit && id) {
        await updateJob(id, payload)
        toast.success('Job updated.')
      } else {
        await createJob(payload)
        toast.success('Job created.')
      }
      navigate('/repairs')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save repair job.')
    } finally {
      setSaving(false)
    }
  }

  // Don't render the form until license & job data are ready.
  if (!licenseChecked || loadingJob) {
    return (
      <div className="page-loader">
        <div className="spinner" />
      </div>
    )
  }
  if (!isEdit && !canCreateJobs(licenseStatus)) {
    return (
      <Card variant="base" className="flex-col items-center justify-center py-12 text-center">
        <h2 className="heading-2 mb-4">License required</h2>
        <p className="text-body-md text-muted mb-6">
          Your trial has ended or your license is revoked. Activate a license
          in Settings to create new repair jobs.
        </p>
        <a className="btn btn-primary" href="#/settings">
          Go to Settings
        </a>
      </Card>
    )
  }

  return (
    <form className="flex-col" onSubmit={onSubmit} style={{ display: 'flex', gap: 'var(--spacing-lg)', maxWidth: 920, margin: '0 auto' }}>
      <div className="flex items-center gap-sm flex-wrap mb-4">
        <a className="btn btn-ghost" style={{ padding: '8px' }} href="#/repairs" aria-label="Back to repairs">
          <ArrowLeft size={16} />
        </a>
        <h1 className="heading-2">
          {isEdit ? 'Edit Repair Job' : 'New Repair Job'}
        </h1>
      </div>

      {/* 1. Client details */}
      <Card variant="base" className="flex-col gap-md">
        <div className="flex items-center gap-sm pb-4 mb-4" style={{ borderBottom: '1px solid var(--color-hairline)' }}>
          <User className="text-brand-green-dark" />
          <h3 className="heading-4">Client Details</h3>
        </div>
        <div className="grid grid-cols-2 gap-md">
          <div className="flex-col gap-xs">
            <label htmlFor="client_name">
              Customer Name<span className="req">*</span>
            </label>
            <Input
              id="client_name"
              fullWidth
              value={form.client_name}
              onChange={(e) => set('client_name', e.target.value)}
            />
            {errors.client_name && (
              <span className="field-error">{errors.client_name}</span>
            )}
          </div>
          <div className="field">
            <label htmlFor="mobile_number">
              Mobile Number<span className="req">*</span>
            </label>
            <Input
              id="mobile_number"
              fullWidth
              value={form.mobile_number}
              onChange={(e) => set('mobile_number', e.target.value)}
              placeholder="+91 …"
            />
            {errors.mobile_number && (
              <span className="field-error">{errors.mobile_number}</span>
            )}
          </div>
          <div className="flex-col gap-xs">
            <label htmlFor="address">Address</label>
            <textarea
              id="address"
              className="input"
              style={{ minHeight: 80, padding: '12px' }}
              value={form.address}
              onChange={(e) => set('address', e.target.value)}
            />
          </div>
        </div>
      </Card>

      {/* 2. Device information */}
      <Card variant="base" className="flex-col gap-md">
        <div className="flex items-center gap-sm pb-4 mb-4" style={{ borderBottom: '1px solid var(--color-hairline)' }}>
          <Laptop className="text-brand-green-dark" />
          <h3 className="heading-4">Device Information</h3>
        </div>
        <div className="grid grid-cols-2 gap-md">
          <div className="flex-col gap-xs">
            <label>Device Type</label>
            <div className="flex flex-wrap gap-2">
              {(['Laptop', 'Desktop', 'Custom'] as DeviceOption[]).map((opt) => (
                <Button
                  type="button"
                  key={opt}
                  variant={form.device_option === opt ? 'primary' : 'ghost'}
                  onClick={() => {
                    set('device_option', opt)
                    if (opt !== 'Custom') set('device_type', opt)
                  }}
                >
                  {opt}
                </Button>
              ))}
            </div>
          </div>
          {form.device_option === 'Custom' && (
            <div className="field">
              <label htmlFor="device_type">
                Custom Device Type<span className="req">*</span>
              </label>
              <Input
                id="device_type"
                fullWidth
                value={form.device_type}
                onChange={(e) => set('device_type', e.target.value)}
                placeholder="e.g. Tablet, All-in-One"
              />
              {errors.device_type && (
                <span className="field-error">{errors.device_type}</span>
              )}
            </div>
          )}
          <div className="field">
            <label htmlFor="device_brand">
              Brand<span className="req">*</span>
            </label>
            <Input
              id="device_brand"
              fullWidth
              value={form.device_brand}
              onChange={(e) => set('device_brand', e.target.value)}
              placeholder="HP, Dell, Lenovo…"
            />
            {errors.device_brand && (
              <span className="field-error">{errors.device_brand}</span>
            )}
          </div>
          <div className="field">
            <label htmlFor="device_model">
              Model<span className="req">*</span>
            </label>
            <Input
              id="device_model"
              fullWidth
              value={form.device_model}
              onChange={(e) => set('device_model', e.target.value)}
              placeholder="Pavilion 15, ThinkPad X1…"
            />
            {errors.device_model && (
              <span className="field-error">{errors.device_model}</span>
            )}
          </div>
          <div className="field">
            <label htmlFor="serial_number">Serial Number</label>
            <Input
              id="serial_number"
              fullWidth
              value={form.serial_number}
              onChange={(e) => set('serial_number', e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="repair_issue">
              Repair Issue<span className="req">*</span>
            </label>
            <Input
              id="repair_issue"
              fullWidth
              value={form.repair_issue}
              onChange={(e) => set('repair_issue', e.target.value)}
              placeholder="Not booting, screen cracked…"
            />
            {errors.repair_issue && (
              <span className="field-error">{errors.repair_issue}</span>
            )}
          </div>
          <div className="field field--full">
            <label htmlFor="repair_notes">Repair Notes (internal)</label>
            <textarea
              id="repair_notes"
              className="input"
              style={{ minHeight: 80, padding: '12px' }}
              value={form.repair_notes}
              onChange={(e) => set('repair_notes', e.target.value)}
              placeholder="Diagnostics, parts ordered, technician observations…"
            />
          </div>
        </div>
      </Card>

      {/* 3. Diagnostics & components (parts) */}
      <Card variant="base" className="flex-col gap-md">
        <div className="flex items-center gap-sm pb-4 mb-4" style={{ borderBottom: '1px solid var(--color-hairline)' }}>
          <Stethoscope className="text-brand-green-dark" />
          <h3 className="heading-4">Diagnostics &amp; Components</h3>
        </div>
        <ProductPicker
          products={products}
          value={form.job_products}
          onChange={(next) => set('job_products', next)}
          jobId={id ?? 'pending'}
        />
      </Card>

      {/* 4. Capital ledger & workflow */}
      <Card variant="base" className="flex-col gap-md">
        <div className="flex items-center gap-sm pb-4 mb-4" style={{ borderBottom: '1px solid var(--color-hairline)' }}>
          <Calculator className="text-brand-green-dark" />
          <h3 className="heading-4">Capital Ledger &amp; Workflow</h3>
        </div>
        <div className="grid grid-cols-2 gap-md">
          <div className="flex-col gap-xs">
            <label htmlFor="repair_charge">Labor Charge (₹)</label>
            <Input
              id="repair_charge"
              type="number"
              min={0}
              fullWidth
              value={form.repair_charge}
              onChange={(e) =>
                set('repair_charge', Number(e.target.value) || 0)
              }
            />
          </div>
          <div className="field">
            <label htmlFor="advance_paid">Advance Paid (₹)</label>
            <Input
              id="advance_paid"
              type="number"
              min={0}
              fullWidth
              value={form.advance_paid}
              onChange={(e) =>
                set('advance_paid', Number(e.target.value) || 0)
              }
            />
          </div>
          <div className="field">
            <label htmlFor="status">Status</label>
            <select
              id="status"
              className="select"
              value={form.status}
              onChange={(e) => set('status', e.target.value as RepairStatus)}
            >
              <option value="Pending">Pending</option>
              <option value="Repaired">Repaired</option>
              <option value="Return">Return</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="payment_status">Payment Status</label>
            <select
              id="payment_status"
              className="select"
              value={form.payment_status}
              onChange={(e) =>
                set('payment_status', e.target.value as PaymentStatus)
              }
            >
              <option value="Unpaid">Unpaid</option>
              <option value="Paid">Paid</option>
            </select>
          </div>
          <div className="field field--full">
            <label htmlFor="intake_date" className="text-body-sm font-medium text-ink">
              Intake Date
            </label>
            <div className="flex items-center gap-sm flex-wrap">
              {!form.customDateOn ? (
                <>
                  <div
                    className="input flex items-center gap-sm flex-1"
                    style={{ minWidth: 'min(200px, 100%)' }}
                  >
                    <Calendar size={16} className="text-steel" />
                    <span className="text-ink">
                      {formatReadableDate(isEdit ? form.customDate : toLocalDateInput())}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-field focus-ring"
                    onClick={() => {
                      set('customDateOn', true)
                      setTimeout(() => {
                        dateInputRef.current?.focus()
                        dateInputRef.current?.showPicker?.()
                      }, 0)
                    }}
                  >
                    <Calendar size={15} /> Custom Date
                  </button>
                </>
              ) : (
                <>
                  <Input
                    ref={dateInputRef}
                    id="intake_date"
                    type="date"
                    className="flex-1"
                    style={{ minWidth: 'min(200px, 100%)' }}
                    value={form.customDate}
                    onChange={(e) => set('customDate', e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-field focus-ring"
                    onClick={() => {
                      set('customDateOn', false)
                      set('customDate', toLocalDateInput())
                    }}
                  >
                    <RotateCcw size={15} /> Use Today
                  </button>
                </>
              )}
            </div>
            <span className="text-xs text-steel">
              {form.customDateOn
                ? 'Choose any past (back date) or upcoming intake date.'
                : 'Defaults to today’s date. Click Custom Date to choose a past or upcoming date.'}
            </span>
            {errors.customDate && (
              <span className="field-error">{errors.customDate}</span>
            )}
          </div>
        </div>

        <div className="mt-6 flex-col gap-sm" style={{ borderTop: '1px solid var(--color-hairline)', paddingTop: 'var(--spacing-md)' }}>
          <div className="flex justify-between items-center text-body-sm text-muted">
            <span>Labor Charge</span>
            <span>{formatINR(form.repair_charge)}</span>
          </div>
          <div className="flex justify-between items-center text-body-sm text-muted">
            <span>Parts Total ({form.job_products.length})</span>
            <span>{formatINR(partsTotal)}</span>
          </div>
          <div className="flex justify-between items-center text-body-md mt-2">
            <strong className="text-ink">Grand Total</strong>
            <strong className="text-ink">{formatINR(grandTotal)}</strong>
          </div>
          <div className="flex justify-between items-center text-body-sm text-muted mt-2">
            <span>Advance Paid</span>
            <span>− {formatINR(form.advance_paid)}</span>
          </div>
          <div className="flex justify-between items-center text-heading-4 mt-4 pt-4" style={{ borderTop: '1px dashed var(--color-hairline-strong)' }}>
            <strong className="text-ink">Balance Due</strong>
            <strong style={{ color: balanceDue > 0 ? 'var(--color-accent-pink)' : 'var(--color-brand-green)' }}>
              {formatINR(balanceDue)}
            </strong>
          </div>
        </div>
      </Card>

      <div className="flex justify-between gap-md flex-wrap mt-6">
        <a className="btn btn-ghost" href="#/repairs">
          Cancel
        </a>
        <Button type="submit" variant="primary" disabled={saving}>
          <Save size={16} className="mr-2 inline" />{' '}
          {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Job'}
        </Button>
      </div>
    </form>
  )
}
