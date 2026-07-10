/**
 * InvoicePage — preview & print an invoice. License-gated. PRD §6.6.
 * Records the printed job_id for trial limiting (INV-P13/14).
 */

import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Printer, ArrowLeft, Lock } from 'lucide-react'
import toast from 'react-hot-toast'
import type { LicenseState } from '../services/licenseService'
import {
  canPrintInvoice,
  getLicenseState,
  recordPrintedInvoice,
} from '../services/licenseService'
import { getJob } from '../services/repairService'
import { getSettings } from '../services/storageService'
import InvoicePrintTemplate from '../components/InvoicePrintTemplate'

export default function InvoicePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [state, setState] = useState<{
    ready: boolean
    license?: LicenseState
    jobId?: string
  }>({ ready: false })

  useEffect(() => {
    getLicenseState().then((license) =>
      setState({ ready: true, license, jobId: id }),
    )
  }, [id])

  if (!state.ready || !state.license) {
    return (
      <div className="page-loader">
        <div className="spinner" />
      </div>
    )
  }

  const job = id ? getJob(id) : undefined
  if (!job) {
    toast.error('Job not found.')
    navigate('/repairs')
    return null
  }

  const settings = getSettings()
  const printable = canPrintInvoice(state.license.status, job.job_id)

  const onPrint = () => {
    if (!printable) {
      toast.error(
        'Printing limit reached. Activate a license to print more invoices.',
      )
      return
    }
    recordPrintedInvoice(job.job_id)
    window.print()
  }

  if (!printable) {
    return (
      <div className="flex-col items-center" style={{ display: 'flex', gap: 16 }}>
        <div className="card card--pad text-center" style={{ maxWidth: 460 }}>
          <div className="empty-state" style={{ padding: '24px 12px' }}>
            <div className="empty-state__icon" style={{ color: 'var(--color-warning)' }}>
              <Lock />
            </div>
            <div className="fw-700">Printing locked</div>
            <div className="text-sm text-sec">
              Trial mode allows {state.license.trialLimit} printed invoices.
              Activate a license in Settings for unlimited printing.
            </div>
            <a className="btn btn--primary mt-4" href="#/settings">
              Go to Settings
            </a>
          </div>
        </div>
        <InvoicePrintTemplate job={job} settings={settings} />
      </div>
    )
  }

  return (
    <div>
      <div className="invoice-toolbar no-print">
        <a className="btn btn--ghost" href="#/repairs">
          <ArrowLeft size={16} /> Back
        </a>
        <div className="text-sm text-sec font-mono">{job.job_id}</div>
        <button className="btn btn--primary" onClick={onPrint}>
          <Printer size={16} /> Print Invoice
        </button>
      </div>
      <InvoicePrintTemplate job={job} settings={settings} />
    </div>
  )
}
