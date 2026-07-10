/**
 * RepairFormPage — create / edit a repair job. Multi-section form with a
 * live ledger summary and a ProductPicker. PRD §6.3.2.
 */

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  User,
  Laptop,
  Stethoscope,
  Calculator,
  Save,
  ArrowLeft,
} from 'lucide-react'
import toast from 'react-hot-toast'
import type {
  DeviceType,
  JobProduct,
  PaymentStatus,
  RepairStatus,
} from '../types'
import { createJob, getJob, updateJob } from '../services/repairService'
import { getAllProducts } from '../services/productService'
import ProductPicker from '../components/ProductPicker'
import {
  canCreateJobs,
  getLicenseState,
} from '../services/licenseService'
import type { LicenseStatus } from '../types'
import { formatINR } from '../services/whatsappService'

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
  customDate: new Date().toISOString().slice(0, 10),
  job_products: [],
}

export default function RepairFormPage() {
  const { id } = useParams<{ id?: string }>()
  const navigate = useNavigate()
  const isEdit = Boolean(id)

  const [form, setForm] = useState<FormState>(EMPTY)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [licenseStatus, setLicenseStatus] = useState<LicenseStatus>('trial')
  const [licenseChecked, setLicenseChecked] = useState(false)

  useEffect(() => {
    getLicenseState().then((s) => {
      setLicenseStatus(s.status)
      setLicenseChecked(true)
    })
  }, [])

  // Load existing job in edit mode.
  useEffect(() => {
    if (!id) return
    const job = getJob(id)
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
      customDate: new Date(job.created_at).toISOString().slice(0, 10),
      job_products: job.job_products,
    })
  }, [id, navigate])

  const products = useMemo(() => getAllProducts(), [])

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
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const onSubmit = (e: FormEvent) => {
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
        ? new Date(form.customDate).toISOString()
        : undefined,
    }

    if (isEdit && id) {
      updateJob(id, payload)
      toast.success('Job updated.')
    } else {
      createJob(payload)
      toast.success('Job created.')
    }
    navigate('/repairs')
  }

  // Don't render the form until license is known (prevents flicker / accidental
  // create when blocked).
  if (!licenseChecked) {
    return (
      <div className="page-loader">
        <div className="spinner" />
      </div>
    )
  }
  if (!isEdit && !canCreateJobs(licenseStatus)) {
    return (
      <div className="card card--pad text-center">
        <div className="page-title">License required</div>
        <p className="text-sec mt-2">
          Your trial has ended or your license is revoked. Activate a license
          in Settings to create new repair jobs.
        </p>
        <a className="btn btn--primary mt-4" href="#/settings">
          Go to Settings
        </a>
      </div>
    )
  }

  return (
    <form className="flex-col" onSubmit={onSubmit} style={{ display: 'flex', gap: 16, maxWidth: 920, margin: '0 auto' }}>
      <div className="flex items-center gap-3 flex-wrap">
        <a className="btn--icon" href="#/repairs" aria-label="Back to repairs">
          <ArrowLeft size={16} />
        </a>
        <div className="page-title">
          {isEdit ? 'Edit Repair Job' : 'New Repair Job'}
        </div>
      </div>

      {/* 1. Client details */}
      <section className="form-section">
        <div className="form-section__head">
          <User />
          <h3>Client Details</h3>
        </div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="client_name">
              Customer Name<span className="req">*</span>
            </label>
            <input
              id="client_name"
              className="input"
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
            <input
              id="mobile_number"
              className="input"
              value={form.mobile_number}
              onChange={(e) => set('mobile_number', e.target.value)}
              placeholder="+91 …"
            />
            {errors.mobile_number && (
              <span className="field-error">{errors.mobile_number}</span>
            )}
          </div>
          <div className="field field--full">
            <label htmlFor="address">Address</label>
            <textarea
              id="address"
              className="textarea"
              value={form.address}
              onChange={(e) => set('address', e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* 2. Device information */}
      <section className="form-section">
        <div className="form-section__head">
          <Laptop />
          <h3>Device Information</h3>
        </div>
        <div className="form-grid">
          <div className="field">
            <label>Device Type</label>
            <div className="flex gap-2">
              {(['Laptop', 'Desktop', 'Custom'] as DeviceOption[]).map((opt) => (
                <button
                  type="button"
                  key={opt}
                  className={`btn btn--sm ${form.device_option === opt ? 'btn--primary' : 'btn--ghost'}`}
                  onClick={() => {
                    set('device_option', opt)
                    if (opt !== 'Custom') set('device_type', opt)
                  }}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
          {form.device_option === 'Custom' && (
            <div className="field">
              <label htmlFor="device_type">
                Custom Device Type<span className="req">*</span>
              </label>
              <input
                id="device_type"
                className="input"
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
            <input
              id="device_brand"
              className="input"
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
            <input
              id="device_model"
              className="input"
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
            <input
              id="serial_number"
              className="input"
              value={form.serial_number}
              onChange={(e) => set('serial_number', e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="repair_issue">
              Repair Issue<span className="req">*</span>
            </label>
            <input
              id="repair_issue"
              className="input"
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
              className="textarea"
              value={form.repair_notes}
              onChange={(e) => set('repair_notes', e.target.value)}
              placeholder="Diagnostics, parts ordered, technician observations…"
            />
          </div>
        </div>
      </section>

      {/* 3. Diagnostics & components (parts) */}
      <section className="form-section">
        <div className="form-section__head">
          <Stethoscope />
          <h3>Diagnostics &amp; Components</h3>
        </div>
        <ProductPicker
          products={products}
          value={form.job_products}
          onChange={(next) => set('job_products', next)}
          jobId={id ?? 'pending'}
        />
      </section>

      {/* 4. Capital ledger & workflow */}
      <section className="form-section">
        <div className="form-section__head">
          <Calculator />
          <h3>Capital Ledger &amp; Workflow</h3>
        </div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="repair_charge">Labor Charge (₹)</label>
            <input
              id="repair_charge"
              type="number"
              min={0}
              className="input"
              value={form.repair_charge}
              onChange={(e) =>
                set('repair_charge', Number(e.target.value) || 0)
              }
            />
          </div>
          <div className="field">
            <label htmlFor="advance_paid">Advance Paid (₹)</label>
            <input
              id="advance_paid"
              type="number"
              min={0}
              className="input"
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
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.customDateOn}
                onChange={(e) => set('customDateOn', e.target.checked)}
              />
              Use a custom intake date
            </label>
            {form.customDateOn && (
              <input
                type="date"
                className="input mt-2"
                value={form.customDate}
                onChange={(e) => set('customDate', e.target.value)}
              />
            )}
          </div>
        </div>

        <div className="ledger mt-4">
          <div className="ledger__row">
            <span>Labor Charge</span>
            <span>{formatINR(form.repair_charge)}</span>
          </div>
          <div className="ledger__row">
            <span>Parts Total ({form.job_products.length})</span>
            <span>{formatINR(partsTotal)}</span>
          </div>
          <div className="ledger__row ledger__row--total">
            <strong>Grand Total</strong>
            <strong>{formatINR(grandTotal)}</strong>
          </div>
          <div className="ledger__row">
            <span>Advance Paid</span>
            <span>− {formatINR(form.advance_paid)}</span>
          </div>
          <div className="ledger__row ledger__row--total">
            <strong>Balance Due</strong>
            <strong style={{ color: balanceDue > 0 ? 'var(--color-danger)' : 'var(--color-success)' }}>
              {formatINR(balanceDue)}
            </strong>
          </div>
        </div>
      </section>

      <div className="flex justify-between gap-3 flex-wrap">
        <a className="btn btn--ghost" href="#/repairs">
          Cancel
        </a>
        <button type="submit" className="btn btn--primary">
          <Save size={16} /> {isEdit ? 'Save Changes' : 'Create Job'}
        </button>
      </div>
    </form>
  )
}
