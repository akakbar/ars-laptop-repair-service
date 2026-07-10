/**
 * LicenseActivation — license status display, activation, deactivation.
 * PRD SET-04 / §6.8.
 */

import { useEffect, useState } from 'react'
import {
  ShieldCheck,
  ShieldAlert,
  Copy,
  KeyRound,
  PowerOff,
  RefreshCw,
} from 'lucide-react'
import toast from 'react-hot-toast'
import type { LicenseState } from '../services/licenseService'
import {
  activateLicense,
  deactivateLicense,
  getLicenseState,
} from '../services/licenseService'

const STATUS_META: Record<
  LicenseState['status'],
  { label: string; variant: string; desc: string }
> = {
  licensed: {
    label: 'Licensed',
    variant: 'success',
    desc: 'Full access — all features unlocked.',
  },
  trial: {
    label: 'Trial',
    variant: 'info',
    desc: 'Limited trial — printing capped at 3 invoices.',
  },
  expired: {
    label: 'Expired',
    variant: 'warning',
    desc: 'Trial limit reached — activate a license to continue.',
  },
  revoked: {
    label: 'Revoked',
    variant: 'danger',
    desc: 'This machine is locked. Contact the administrator.',
  },
}

export default function LicenseActivation() {
  const [state, setState] = useState<LicenseState | null>(null)
  const [keyInput, setKeyInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [deactivationCode, setDeactivationCode] = useState<string | null>(null)
  const [confirmDeactivate, setConfirmDeactivate] = useState(false)

  const refresh = () => getLicenseState().then(setState)
  useEffect(() => {
    refresh()
  }, [])

  const copyInstallId = async () => {
    if (!state) return
    try {
      await navigator.clipboard.writeText(state.installationId)
      toast.success('Installation ID copied.')
    } catch {
      toast.error('Copy failed — select and copy manually.')
    }
  }

  const onActivate = async () => {
    if (!keyInput.trim()) return
    setBusy(true)
    const res = await activateLicense(keyInput.trim())
    setBusy(false)
    if (res.ok) {
      toast.success('License activated! 🎉')
      setKeyInput('')
      refresh()
    } else {
      toast.error(res.error ?? 'Activation failed.')
    }
  }

  const onDeactivate = () => {
    const code = deactivateLicense()
    setDeactivationCode(code)
    setConfirmDeactivate(false)
    toast.success('License deactivated. Save the deactivation code.')
    refresh()
  }

  if (!state) {
    return (
      <div className="card card--pad">
        <div className="spinner" />
      </div>
    )
  }

  const meta = STATUS_META[state.status]

  return (
    <div className="flex-col gap-4" style={{ display: 'flex' }}>
      {/* Status card */}
      <div className="card card--pad">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            {state.status === 'licensed' ? (
              <ShieldCheck color="var(--color-success)" size={28} />
            ) : (
              <ShieldAlert
                color={
                  state.status === 'revoked'
                    ? 'var(--color-danger)'
                    : 'var(--color-warning)'
                }
                size={28}
              />
            )}
            <div>
              <div className="text-xs text-sec">License Status</div>
              <span className={`badge badge--${meta.variant}`}>{meta.label}</span>
            </div>
          </div>
          <button className="btn--icon btn--sm" onClick={refresh} aria-label="Refresh status">
            <RefreshCw size={14} />
          </button>
        </div>
        <div className="text-sm text-sec mt-2">{meta.desc}</div>

        <hr className="divider" />

        <div className="field">
          <label>Installation ID</label>
          <div className="flex gap-2">
            <code className="input font-mono">{state.installationId}</code>
            <button
              className="btn btn--ghost btn--sm"
              onClick={copyInstallId}
              type="button"
            >
              <Copy size={14} /> Copy
            </button>
          </div>
          <div className="text-xs text-muted mt-2">
            Share this ID with the administrator to receive a license key.
          </div>
        </div>

        {state.status === 'trial' && (
          <div className="text-xs text-sec mt-3" style={{ fontStyle: 'italic' }}>
            Trial prints used: {state.printedCount} / {state.trialLimit}
          </div>
        )}
        {state.payload && (
          <div className="text-xs text-sec mt-3">
            Plan: <strong>{state.payload.plan}</strong> · Expires{' '}
            {new Date(state.payload.expiry).toLocaleDateString('en-IN')}
          </div>
        )}
      </div>

      {/* Activation */}
      <div className="card card--pad">
        <div className="section-title flex items-center gap-2">
          <KeyRound size={14} /> Activate License
        </div>
        <div className="field">
          <label htmlFor="license-key">Paste License Key</label>
          <textarea
            id="license-key"
            className="textarea font-mono"
            placeholder="Paste the Base64 license key from the administrator…"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            disabled={state.status === 'revoked'}
            rows={3}
          />
        </div>
        <button
          className="btn btn--primary btn--block mt-2"
          onClick={onActivate}
          disabled={busy || !keyInput.trim() || state.status === 'revoked'}
        >
          {busy ? 'Verifying…' : 'Activate'}
        </button>
      </div>

      {/* Deactivation */}
      {state.status === 'licensed' && (
        <div className="card card--pad">
          <div className="section-title">Deactivate / Transfer</div>
          <p className="text-sm text-sec mb-4">
            Deactivate this license to move it to another machine. You'll
            receive a deactivation code to send to the administrator.
          </p>
          {confirmDeactivate ? (
            <div className="flex gap-2">
              <button
                className="btn btn--ghost"
                onClick={() => setConfirmDeactivate(false)}
              >
                Cancel
              </button>
              <button className="btn btn--danger" onClick={onDeactivate}>
                <PowerOff size={15} /> Confirm Deactivate
              </button>
            </div>
          ) : (
            <button
              className="btn btn--danger"
              onClick={() => setConfirmDeactivate(true)}
            >
              <PowerOff size={15} /> Deactivate License
            </button>
          )}
        </div>
      )}

      {deactivationCode && (
        <div className="card card--pad" style={{ borderColor: 'var(--color-warning)' }}>
          <div className="section-title" style={{ color: 'var(--color-warning)' }}>
            Deactivation Code — Save This
          </div>
          <textarea
            className="textarea font-mono"
            readOnly
            value={deactivationCode}
            rows={3}
            onFocus={(e) => e.currentTarget.select()}
          />
          <div className="text-xs text-sec mt-2">
            Send this code to the administrator to receive a replacement
            license key for your new machine.
          </div>
        </div>
      )}
    </div>
  )
}
