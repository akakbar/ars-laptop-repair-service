/**
 * SettingsPage — shop profile, password change, theme, license, pricing,
 * backup. PRD §6.11.
 *
 * Shop profile save persists to localStorage then reloads the page after a
 * short delay (PRD SET-07) so every screen re-reads fresh state.
 */

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import {
  Store,
  KeyRound,
  Palette,
  ShieldCheck,
  CreditCard,
  DatabaseBackup,
  Save,
  Download,
  Upload,
  Check,
} from 'lucide-react'
import toast from 'react-hot-toast'
import type { BackupData, ShopSettings, ThemeName } from '../types'
import { getLastBackupTime } from '../services/storageService'
import {
  DEFAULT_SETTINGS,
  getSettings,
  setSettings,
} from '../services/settingsService'
import { useTheme } from '../contexts/ThemeContext'
import {
  exportBackup,
  readBackupFile,
  restoreBackup,
} from '../services/backupService'
import {
  buildPurchaseUrl,
  formatINR,
} from '../services/whatsappService'
import { ensureInstallationId } from '../services/licenseService'
import { updateCurrentPassword } from '../services/authService'
import LicenseActivation from '../components/LicenseActivation'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Badge } from '../components/ui/Badge'

// ─────────────────────────────────────────────────────────────────────────────
// Theme catalog (PRD §6.10)
// ─────────────────────────────────────────────────────────────────────────────

interface ThemeEntry {
  key: ThemeName
  label: string
  desc: string
  /** CSS gradient used for the swatch preview strip. */
  preview: string
}

const THEMES: ThemeEntry[] = [
  {
    key: 'elite-light',
    label: 'Elite Light',
    desc: 'Clean, professional layout',
    preview: 'linear-gradient(135deg, #f4f6fb, #dbeafe)',
  },
  {
    key: 'premium-dark',
    label: 'Premium Dark',
    desc: 'Sleek dark blue highlights',
    preview: 'linear-gradient(135deg, #0b1220, #1e3a8a)',
  },
  {
    key: 'deep-amoled',
    label: 'Deep AMOLED',
    desc: 'Pure black for OLED screens',
    preview: 'linear-gradient(135deg, #000000, #1a1a1a)',
  },
  {
    key: 'cyber-neon',
    label: 'Cyber Neon',
    desc: 'Cyan & pink retro glow',
    preview: 'linear-gradient(135deg, #0a0a14, #06b6d4 60%, #ec4899)',
  },
  {
    key: 'soft-pastel',
    label: 'Soft Pastel',
    desc: 'Warm lavender tones',
    preview: 'linear-gradient(135deg, #faf7ff, #ddd6fe 60%, #fbcfe8)',
  },
  {
    key: 'auto-system',
    label: 'Auto System',
    desc: 'Follows OS preference',
    preview:
      'linear-gradient(135deg, #f4f6fb 0%, #f4f6fb 50%, #0b1220 50%, #0b1220 100%)',
  },
]

// ─────────────────────────────────────────────────────────────────────────────
// Pricing plans (PRD §9 / SET-05)
// ─────────────────────────────────────────────────────────────────────────────

interface Plan {
  label: string
  price: number
  duration: string
  featured?: boolean
  tag?: string
}

const PLANS: Plan[] = [
  { label: '1 Month License', price: 299, duration: '31 days' },
  {
    label: '6 Months License',
    price: 1499,
    duration: '183 days',
    featured: true,
    tag: 'Popular',
  },
  { label: '1 Year License', price: 2999, duration: '365 days', tag: 'Best Value' },
]

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────

export default function SettingsPage() {
  const { theme, setTheme } = useTheme()
  const lastBackup = useMemo(() => getLastBackupTime(), [])

  const [profile, setProfile] = useState<ShopSettings>(DEFAULT_SETTINGS)
  const [loadingProfile, setLoadingProfile] = useState(true)
  const [busyAction, setBusyAction] = useState(false)
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const [confirmRestore, setConfirmRestore] = useState<BackupData | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let active = true
    getSettings()
      .then((s) => {
        if (active) setProfile(s)
      })
      .catch((err) => {
        if (active) toast.error(err instanceof Error ? err.message : 'Failed to load settings.')
      })
      .finally(() => {
        if (active) setLoadingProfile(false)
      })
    return () => {
      active = false
    }
  }, [])

  const set = (key: keyof ShopSettings, val: string) =>
    setProfile((p) => ({ ...p, [key]: val }))

  // ── Shop profile save ─────────────────────────────────────────────────────
  const onProfileSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!profile.owner_name.trim() || !profile.shop_name.trim()) {
      toast.error('Owner name and shop name are required.')
      return
    }
    setBusyAction(true)
    try {
      await setSettings({ ...profile, demo_password: '' })
      toast.success('Settings saved.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save settings.')
    } finally {
      setBusyAction(false)
    }
  }

  // ── Password change ───────────────────────────────────────────────────────
  const onPasswordSave = async (e: FormEvent) => {
    e.preventDefault()
    if (pw.next !== pw.confirm) {
      toast.error('New passwords do not match.')
      return
    }
    setBusyAction(true)
    const res = await updateCurrentPassword(pw.current, pw.next)
    setBusyAction(false)
    if (!res.ok) {
      toast.error(res.error ?? 'Could not update password.')
      return
    }
    toast.success('Password changed.')
    setPw({ current: '', next: '', confirm: '' })
  }

  // ── Backup ─────────────────────────────────────────────────────────────────
  const onExport = async () => {
    setBusyAction(true)
    try {
      await exportBackup()
      toast.success('Backup exported.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to export backup.')
    } finally {
      setBusyAction(false)
    }
  }

  const onFilePicked = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const result = await readBackupFile(file)
    if (!result.valid || !result.data) {
      toast.error(result.error ?? 'Invalid backup file.')
      e.target.value = ''
      return
    }
    setConfirmRestore(result.data)
    e.target.value = ''
  }

  const onRestoreConfirm = async () => {
    if (!confirmRestore) return
    setBusyAction(true)
    try {
      await restoreBackup(confirmRestore)
      toast.success('Backup restored. Reloading…')
      setConfirmRestore(null)
      setTimeout(() => window.location.reload(), 600)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to restore backup.')
    } finally {
      setBusyAction(false)
    }
  }

  // ── Buy via WhatsApp ───────────────────────────────────────────────────────
  const buyUrl = (plan: Plan) => {
    const installationId = ensureInstallationId()
    return buildPurchaseUrl(
      {
        shopName: profile.shop_name,
        shopContact: profile.shop_contact,
        ownerName: profile.owner_name,
      },
      installationId,
      plan.label,
      plan.price,
    )
  }

  const formattedBackup = lastBackup
    ? new Date(lastBackup).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : null

  if (loadingProfile) {
    return (
      <div className="page-loader">
        <div className="spinner" />
      </div>
    )
  }

  return (
    <div className="flex-col gap-lg" style={{ maxWidth: 920, margin: '0 auto' }}>
      <div>
        <h1 className="heading-2">Settings</h1>
        <p className="text-subtitle text-muted mt-2">
          Configure your shop, security, license, and data.
        </p>
      </div>

      {/* 1. Shop Profile (SET-01) */}
      <form className="card card-base flex-col gap-md" onSubmit={onProfileSave}>
        <div className="flex items-center gap-sm pb-4 mb-4" style={{ borderBottom: '1px solid var(--color-hairline)' }}>
          <Store className="text-brand-green-dark" />
          <h3 className="heading-4">Shop Profile</h3>
        </div>
        <div className="grid grid-cols-2 gap-md">
          <div className="flex-col gap-xs">
            <label htmlFor="owner_name">Owner / Technician Name</label>
            <Input
              id="owner_name"
              fullWidth
              value={profile.owner_name}
              onChange={(e) => set('owner_name', e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="shop_name">Shop Name</label>
            <Input
              id="shop_name"
              fullWidth
              value={profile.shop_name}
              onChange={(e) => set('shop_name', e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="shop_contact">Contact Number</label>
            <Input
              id="shop_contact"
              fullWidth
              value={profile.shop_contact}
              onChange={(e) => set('shop_contact', e.target.value)}
              placeholder="+91 …"
            />
          </div>
          <div className="field">
            <label htmlFor="shop_email">Email</label>
            <Input
              id="shop_email"
              type="email"
              fullWidth
              value={profile.shop_email}
              onChange={(e) => set('shop_email', e.target.value)}
              placeholder="shop@example.com"
            />
          </div>
          <div className="field field--full">
            <label htmlFor="shop_address">Address</label>
            <textarea
              id="shop_address"
              className="input"
              style={{ minHeight: 80, padding: '12px' }}
              value={profile.shop_address}
              onChange={(e) => set('shop_address', e.target.value)}
            />
          </div>
        </div>
        <div className="flex justify-between items-center gap-sm flex-wrap mt-6">
          <span className="text-xs text-muted">
            This information appears on invoices and WhatsApp messages.
          </span>
          <Button type="submit" variant="primary" disabled={busyAction}>
            <Save size={16} className="mr-2 inline" /> Save Profile
          </Button>
        </div>
      </form>

      {/* 2. Password Change (SET-02) */}
      <form className="card card-base flex-col gap-md" onSubmit={onPasswordSave}>
        <div className="flex items-center gap-sm pb-4 mb-4" style={{ borderBottom: '1px solid var(--color-hairline)' }}>
          <KeyRound className="text-brand-green-dark" />
          <h3 className="heading-4">Change Password</h3>
        </div>
        <div className="grid grid-cols-2 gap-md">
          <div className="flex-col gap-xs">
            <label htmlFor="pw_current">Current Password</label>
            <Input
              id="pw_current"
              type="password"
              fullWidth
              value={pw.current}
              onChange={(e) => setPw((p) => ({ ...p, current: e.target.value }))}
              autoComplete="current-password"
            />
          </div>
          <div className="field">
            <label htmlFor="pw_next">New Password</label>
            <Input
              id="pw_next"
              type="password"
              fullWidth
              value={pw.next}
              onChange={(e) => setPw((p) => ({ ...p, next: e.target.value }))}
              autoComplete="new-password"
            />
          </div>
          <div className="field">
            <label htmlFor="pw_confirm">Confirm New Password</label>
            <Input
              id="pw_confirm"
              type="password"
              fullWidth
              value={pw.confirm}
              onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))}
              autoComplete="new-password"
            />
          </div>
        </div>
        <div className="flex justify-end mt-4">
          <Button type="submit" variant="primary">
            <KeyRound size={16} className="mr-2 inline" /> Update Password
          </Button>
        </div>
      </form>

      {/* 3. Theme Selector (SET-03) */}
      <Card variant="base" className="flex-col gap-md">
        <div className="flex items-center gap-sm pb-4 mb-4" style={{ borderBottom: '1px solid var(--color-hairline)' }}>
          <Palette className="text-brand-green-dark" />
          <h3 className="heading-4">Appearance</h3>
        </div>
        <p className="text-body-sm text-muted mb-4">
          Current theme: <strong className="text-ink">{THEMES.find((t) => t.key === theme)?.label}</strong>.
          Changes apply instantly.
        </p>
        <div className="theme-grid">
          {THEMES.map((t) => {
            const active = theme === t.key
            return (
              <button
                key={t.key}
                type="button"
                className={`theme-swatch ${active ? 'active' : ''}`}
                onClick={() => {
                  setTheme(t.key)
                  toast.success(`Theme: ${t.label}`)
                }}
                aria-pressed={active}
              >
                <div
                  className="theme-swatch__preview"
                  style={{ background: t.preview }}
                />
                <div className="theme-swatch__name">{t.label}</div>
                <div className="theme-swatch__desc">{t.desc}</div>
                {active && (
                  <Badge
                    variant="green"
                    style={{ position: 'absolute', top: 8, right: 8 }}
                  >
                    <Check size={12} className="mr-1 inline" /> Active
                  </Badge>
                )}
              </button>
            )
          })}
        </div>
      </Card>

      {/* 4. License Management (SET-04) */}
      <Card variant="base" className="flex-col gap-md">
        <div className="flex items-center gap-sm pb-4 mb-4" style={{ borderBottom: '1px solid var(--color-hairline)' }}>
          <ShieldCheck className="text-brand-green-dark" />
          <h3 className="heading-4">License Management</h3>
        </div>
        <LicenseActivation />
      </Card>

      {/* 5. Licensing Plans (SET-05) */}
      <Card variant="base" className="flex-col gap-md">
        <div className="flex items-center gap-sm pb-4 mb-4" style={{ borderBottom: '1px solid var(--color-hairline)' }}>
          <CreditCard className="text-brand-green-dark" />
          <h3 className="heading-4">License Plans</h3>
        </div>
        <p className="text-body-sm text-muted mb-4">
          Purchase a license via WhatsApp. Share your Installation ID and complete
          the payment — you'll receive a signed license key to activate above.
        </p>
        <div className="grid grid-cols-3 gap-md">
          {PLANS.map((plan) => (
            <Card
              key={plan.label}
              variant={plan.featured ? 'pricing-featured' : 'pricing'}
              className="flex-col items-center justify-center relative text-center"
            >
              {plan.tag && <Badge variant="popular" className="absolute" style={{ top: -14, left: '50%', transform: 'translateX(-50%)' }}>{plan.tag}</Badge>}
              <div className="text-body-sm-medium text-muted mb-sm">{plan.label}</div>
              <div className="heading-2 text-ink mb-xs">
                {formatINR(plan.price)}{' '}
              </div>
              <div className="text-xs text-steel mb-lg">{plan.duration}</div>
              <a
                className="btn btn-primary focus-ring"
                style={{ width: '100%', textAlign: 'center' }}
                href={buyUrl(plan)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Buy via WhatsApp
              </a>
            </Card>
          ))}
        </div>
      </Card>

      {/* 6. Data Backup (SET-06) */}
      <Card variant="base" className="flex-col gap-md">
        <div className="flex items-center gap-sm pb-4 mb-4" style={{ borderBottom: '1px solid var(--color-hairline)' }}>
          <DatabaseBackup className="text-brand-green-dark" />
          <h3 className="heading-4">Data &amp; Backup</h3>
        </div>
        <div className="text-body-sm text-muted mb-4">
          Export a full JSON backup of all jobs, products, settings, and license
          data. Restore replaces all current data. <strong className="text-ink">Theme is not included</strong> —
          it stays as a local preference.
        </div>
        <div className="flex items-center gap-sm flex-wrap">
          <Button variant="primary" onClick={onExport} disabled={busyAction}>
            <Download size={16} className="mr-2 inline" /> Export Backup
          </Button>
          <Button
            variant="ghost"
            onClick={() => fileRef.current?.click()}
            disabled={busyAction}
          >
            <Upload size={16} className="mr-2 inline" /> Import &amp; Restore
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={onFilePicked}
            className="hidden"
          />
        </div>
        {formattedBackup && (
          <div className="text-xs text-muted mt-4">
            Last backup: <strong className="text-ink">{formattedBackup}</strong>
          </div>
        )}
      </Card>

      {/* Restore confirmation */}
      {confirmRestore && (
        <div className="modal-backdrop" onClick={() => setConfirmRestore(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal__head">
              <h3>Restore Backup?</h3>
            </div>
            <div className="modal__body">
              <p className="text-sm">
                This will <strong>replace all current data</strong> (jobs,
                products, settings, license) with the contents of the backup file.
                This cannot be undone. The page will reload after restore.
              </p>
            </div>
            <div className="modal__foot">
              <Button
                variant="ghost"
                onClick={() => setConfirmRestore(null)}
              >
                Cancel
              </Button>
              <Button variant="danger" onClick={onRestoreConfirm}>
                Restore &amp; Replace
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
