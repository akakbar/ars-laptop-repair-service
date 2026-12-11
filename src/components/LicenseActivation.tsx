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
import { getDeactivationCode } from '../services/storageService'
import { Button } from './ui/Button'
import { Badge } from './ui/Badge'
import { Card } from './ui/Card'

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

  const refresh = () => {
    getLicenseState().then((s) => {
      setState(s)
      setDeactivationCode(s.status === 'revoked' ? getDeactivationCode() : null)
    })
  }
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
      setDeactivationCode(null)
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
      <Card variant="base" className="flex-col p-lg">
        <div className="spinner" />
      </Card>
    )
  }

  const meta = STATUS_META[state.status]

  return (
    <div className="flex-col gap-md">
      {/* Status card */}
      <Card variant="base" className="flex-col gap-md">
        <div className="flex items-center justify-between flex-wrap gap-sm">
          <div className="flex items-center gap-sm">
            {state.status === 'licensed' ? (
              <ShieldCheck color="var(--color-brand-green)" size={28} />
            ) : (
              <ShieldAlert
                color={
                  state.status === 'revoked'
                    ? 'var(--color-accent-pink)'
                    : 'var(--color-semantic-warning-text)'
                }
                size={28}
              />
            )}
            <div>
              <div className="text-xs text-muted">License Status</div>
              <Badge variant={meta.variant === 'success' ? 'green' : meta.variant === 'warning' ? 'orange' : 'purple'}>
                {meta.label}
              </Badge>
            </div>
          </div>
          <Button variant="ghost" style={{ padding: '8px' }} onClick={refresh} aria-label="Refresh status">
            <RefreshCw size={14} />
          </Button>
        </div>
        <div className="text-body-sm text-muted mt-2">{meta.desc}</div>

        <hr className="border-t border-hairline my-2" />

        <div className="flex-col gap-xs">
          <label className="text-body-sm font-medium">Installation ID</label>
          <div className="flex flex-wrap gap-sm">
            <input
              readOnly
              className="input font-mono flex-1"
              style={{ minWidth: 'min(200px, 100%)' }}
              value={state.installationId}
              onFocus={(e) => e.currentTarget.select()}
            />
            <Button
              variant="ghost"
              onClick={copyInstallId}
              type="button"
            >
              <Copy size={14} className="mr-2 inline" /> Copy
            </Button>
          </div>
          <div className="text-xs text-muted mt-2">
            Share this ID with the administrator to receive a license key.
          </div>
        </div>

        {state.status === 'trial' && (
          <div className="text-xs text-muted mt-3" style={{ fontStyle: 'italic' }}>
            Trial prints used: {state.printedCount} / {state.trialLimit}
          </div>
        )}
        {state.payload && (
          <div className="text-xs text-muted mt-3">
            Plan: <strong className="text-ink">{state.payload.plan}</strong> · Expires{' '}
            {new Date(state.payload.expiry).toLocaleDateString('en-IN')}
          </div>
        )}
      </Card>

      {/* Activation */}
      <Card variant="base" className="flex-col gap-md">
        <div className="flex items-center gap-sm heading-5">
          <KeyRound size={16} className="text-brand-green-dark" /> Activate License
        </div>
        <div className="flex-col gap-xs">
          <label htmlFor="license-key" className="text-body-sm font-medium">Paste License Key</label>
          <textarea
            id="license-key"
            className="input font-mono"
            style={{ minHeight: 80, padding: '12px' }}
            placeholder="Paste the Base64 license key from the administrator…"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            disabled={state.status === 'revoked'}
          />
        </div>
        <Button
          variant="primary"
          style={{ width: '100%', justifyContent: 'center' }}
          className="mt-2"
          onClick={onActivate}
          disabled={busy || !keyInput.trim() || state.status === 'revoked'}
        >
          {busy ? 'Verifying…' : 'Activate'}
        </Button>
      </Card>

      {/* Deactivation */}
      {state.status === 'licensed' && (
        <Card variant="base" className="flex-col gap-md">
          <div className="heading-5">Deactivate / Transfer</div>
          <p className="text-body-sm text-muted mb-4">
            Deactivate this license to move it to another machine. You'll
            receive a deactivation code to send to the administrator.
          </p>
          {confirmDeactivate ? (
            <div className="flex flex-wrap gap-sm">
              <Button
                variant="ghost"
                onClick={() => setConfirmDeactivate(false)}
              >
                Cancel
              </Button>
              <Button variant="ghost" className="text-accent-pink border border-accent-pink" onClick={onDeactivate}>
                <PowerOff size={15} className="mr-2 inline" /> Confirm Deactivate
              </Button>
            </div>
          ) : (
            <Button
              variant="ghost"
              className="text-accent-pink border border-accent-pink w-fit"
              onClick={() => setConfirmDeactivate(true)}
            >
              <PowerOff size={15} className="mr-2 inline" /> Deactivate License
            </Button>
          )}
        </Card>
      )}

      {deactivationCode && (
        <Card variant="base" className="flex-col gap-md border-semantic-warning-text">
          <div className="heading-5 text-semantic-warning-text">
            Deactivation Code — Save This
          </div>
          <textarea
            className="input font-mono"
            style={{ minHeight: 80, padding: '12px' }}
            readOnly
            value={deactivationCode}
            onFocus={(e) => e.currentTarget.select()}
          />
          <div className="text-xs text-muted mt-2">
            Send this code to the administrator to receive a replacement
            license key for your new machine.
          </div>
        </Card>
      )}
    </div>
  )
}
