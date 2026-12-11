/**
 * InvoicePage — preview & print an invoice. License-gated. PRD §6.6.
 * Records the printed job_id for trial limiting (INV-P13/14).
 */

import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Printer, ArrowLeft, Lock } from 'lucide-react'
import toast from 'react-hot-toast'
import type { RepairJob, ShopSettings } from '../types'
import type { LicenseState } from '../services/licenseService'
import {
  canPrintInvoice,
  getLicenseState,
  recordPrintedInvoice,
} from '../services/licenseService'
import { getJob } from '../services/repairService'
import { DEFAULT_SETTINGS, getSettings } from '../services/settingsService'
import InvoicePrintTemplate from '../components/InvoicePrintTemplate'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'

export default function InvoicePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [state, setState] = useState<{
    ready: boolean
    license?: LicenseState
    job?: RepairJob
    settings: ShopSettings
  }>({ ready: false, settings: DEFAULT_SETTINGS })

  useEffect(() => {
    let active = true
    Promise.all([
      getLicenseState(),
      id ? getJob(id) : Promise.resolve(undefined),
      getSettings(),
    ])
      .then(([license, job, settings]) => {
        if (!active) return
        setState({ ready: true, license, job, settings })
        if (!job) {
          toast.error('Job not found.')
          navigate('/repairs', { replace: true })
        }
      })
      .catch((err) => {
        if (!active) return
        toast.error(err instanceof Error ? err.message : 'Failed to load invoice.')
        navigate('/repairs', { replace: true })
      })
    return () => {
      active = false
    }
  }, [id, navigate])

  if (!state.ready || !state.license) {
    return (
      <div className="page-loader">
        <div className="spinner" />
      </div>
    )
  }

  const job = state.job
  if (!job) return null

  const settings = state.settings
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
      <div className="flex-col items-center gap-md">
        <Card variant="base" className="flex-col items-center text-center py-12 px-6" style={{ maxWidth: 460 }}>
          <Lock size={48} className="text-semantic-warning-text mb-4" />
          <h3 className="heading-4">Printing locked</h3>
          <p className="text-body-sm text-muted mt-2">
            Trial mode allows {state.license.trialLimit} printed invoices.
            Activate a license in Settings for unlimited printing.
          </p>
          <div className="flex gap-sm mt-6 flex-wrap justify-center">
            <a className="btn btn-ghost" href="#/repairs">
              Back to Repairs
            </a>
            <a className="btn btn-primary" href="#/settings">
              Go to Settings
            </a>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-sm p-md bg-surface border-b border-hairline mb-lg no-print">
        <a className="btn btn-ghost" href="#/repairs">
          <ArrowLeft size={16} className="mr-2 inline" /> Back
        </a>
        <div className="text-xs text-muted font-mono">{job.job_id}</div>
        <Button variant="primary" onClick={onPrint}>
          <Printer size={16} className="mr-2 inline" /> Print Invoice
        </Button>
      </div>
      <InvoicePrintTemplate job={job} settings={settings} />
    </div>
  )
}
