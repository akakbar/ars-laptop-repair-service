/**
 * SettingsPage — shop profile, password change, theme, license, pricing,
 * backup. PRD §6.11.
 *
 * Shop profile save persists to localStorage then reloads the page after a
 * short delay (PRD SET-07) so every screen re-reads fresh state.
 */

import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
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
import {
  getPassword,
  getSettings,
  getLastBackupTime,
  setSettings,
} from '../services/storageService'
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
import LicenseActivation from '../components/LicenseActivation'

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
  const initial = useMemo(() => getSettings(), [])
  const lastBackup = useMemo(() => getLastBackupTime(), [])

  const [profile, setProfile] = useState<ShopSettings>(initial)
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const [confirmRestore, setConfirmRestore] = useState<BackupData | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const set = (key: keyof ShopSettings, val: string) =>
    setProfile((p) => ({ ...p, [key]: val }))

  // ── Shop profile save ─────────────────────────────────────────────────────
  const onProfileSave = (e: FormEvent) => {
    e.preventDefault()
    if (!profile.owner_name.trim() || !profile.shop_name.trim()) {
      toast.error('Owner name and shop name are required.')
      return
    }
    // Persist the profile only (password handled separately).
    setSettings({ ...profile, demo_password: getPassword() })
    toast.success('Settings saved.')
    // PRD SET-07: reload after a short delay so all screens refresh.
    setTimeout(() => window.location.reload(), 500)
  }

  // ── Password change ───────────────────────────────────────────────────────
  const onPasswordSave = (e: FormEvent) => {
    e.preventDefault()
    if (pw.current !== getPassword()) {
      toast.error('Current password is incorrect.')
      return
    }
    if (pw.next.length < 4) {
      toast.error('New password must be at least 4 characters.')
      return
    }
    if (pw.next !== pw.confirm) {
      toast.error('New passwords do not match.')
      return
    }
    setSettings({ ...getSettings(), demo_password: pw.next })
    toast.success('Password changed.')
    setPw({ current: '', next: '', confirm: '' })
    setTimeout(() => window.location.reload(), 500)
  }

  // ── Backup ─────────────────────────────────────────────────────────────────
  const onExport = () => {
    exportBackup()
    toast.success('Backup exported.')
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

  const onRestoreConfirm = () => {
    if (!confirmRestore) return
    restoreBackup(confirmRestore)
    toast.success('Backup restored. Reloading…')
    setConfirmRestore(null)
    setTimeout(() => window.location.reload(), 600)
  }

  // ── Buy via WhatsApp ───────────────────────────────────────────────────────
  const buyUrl = (plan: Plan) => {
    const settings = getSettings()
    const installationId = ensureInstallationId()
    return buildPurchaseUrl(
      {
        shopName: settings.shop_name,
        shopContact: settings.shop_contact,
        ownerName: settings.owner_name,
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

  return (
    <div className="flex-col" style={{ display: 'flex', gap: 18, maxWidth: 920, margin: '0 auto' }}>
      <div>
        <div className="page-title">Settings</div>
        <div className="page-subtitle">
          Configure your shop, security, license, and data.
        </div>
      </div>

      {/* 1. Shop Profile (SET-01) */}
      <form className="form-section" onSubmit={onProfileSave}>
        <div className="form-section__head">
          <Store />
          <h3>Shop Profile</h3>
        </div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="owner_name">Owner / Technician Name</label>
            <input
              id="owner_name"
              className="input"
              value={profile.owner_name}
              onChange={(e) => set('owner_name', e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="shop_name">Shop Name</label>
            <input
              id="shop_name"
              className="input"
              value={profile.shop_name}
              onChange={(e) => set('shop_name', e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="shop_contact">Contact Number</label>
            <input
              id="shop_contact"
              className="input"
              value={profile.shop_contact}
              onChange={(e) => set('shop_contact', e.target.value)}
              placeholder="+91 …"
            />
          </div>
          <div className="field">
            <label htmlFor="shop_email">Email</label>
            <input
              id="shop_email"
              type="email"
              className="input"
              value={profile.shop_email}
              onChange={(e) => set('shop_email', e.target.value)}
              placeholder="shop@example.com"
            />
          </div>
          <div className="field field--full">
            <label htmlFor="shop_address">Address</label>
            <textarea
              id="shop_address"
              className="textarea"
              value={profile.shop_address}
              onChange={(e) => set('shop_address', e.target.value)}
            />
          </div>
        </div>
        <div className="flex justify-between gap-3 flex-wrap mt-4">
          <span className="text-xs text-sec">
            This information appears on invoices and WhatsApp messages.
          </span>
          <button type="submit" className="btn btn--primary">
            <Save size={16} /> Save Profile
          </button>
        </div>
      </form>

      {/* 2. Password Change (SET-02) */}
      <form className="form-section" onSubmit={onPasswordSave}>
        <div className="form-section__head">
          <KeyRound />
          <h3>Change Password</h3>
        </div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="pw_current">Current Password</label>
            <input
              id="pw_current"
              type="password"
              className="input"
              value={pw.current}
              onChange={(e) => setPw((p) => ({ ...p, current: e.target.value }))}
              autoComplete="current-password"
            />
          </div>
          <div className="field">
            <label htmlFor="pw_next">New Password</label>
            <input
              id="pw_next"
              type="password"
              className="input"
              value={pw.next}
              onChange={(e) => setPw((p) => ({ ...p, next: e.target.value }))}
              autoComplete="new-password"
            />
          </div>
          <div className="field">
            <label htmlFor="pw_confirm">Confirm New Password</label>
            <input
              id="pw_confirm"
              type="password"
              className="input"
              value={pw.confirm}
              onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))}
              autoComplete="new-password"
            />
          </div>
        </div>
        <div className="flex justify-end mt-4">
          <button type="submit" className="btn btn--primary">
            <KeyRound size={16} /> Update Password
          </button>
        </div>
      </form>

      {/* 3. Theme Selector (SET-03) */}
      <section className="form-section">
        <div className="form-section__head">
          <Palette />
          <h3>Appearance</h3>
        </div>
        <div className="text-xs text-sec mb-4">
          Current theme: <strong>{THEMES.find((t) => t.key === theme)?.label}</strong>.
          Changes apply instantly.
        </div>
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
                  <span
                    className="badge badge--info"
                    style={{ position: 'absolute', top: 8, right: 8 }}
                  >
                    <Check size={12} /> Active
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </section>

      {/* 4. License Management (SET-04) */}
      <section className="form-section">
        <div className="form-section__head">
          <ShieldCheck />
          <h3>License Management</h3>
        </div>
        <LicenseActivation />
      </section>

      {/* 5. Licensing Plans (SET-05) */}
      <section className="form-section">
        <div className="form-section__head">
          <CreditCard />
          <h3>License Plans</h3>
        </div>
        <p className="text-sm text-sec mb-4">
          Purchase a license via WhatsApp. Share your Installation ID and complete
          the payment — you'll receive a signed license key to activate above.
        </p>
        <div className="pricing-grid">
          {PLANS.map((plan) => (
            <div
              key={plan.label}
              className={`pricing-card ${plan.featured ? 'pricing-card--featured' : ''}`}
            >
              {plan.tag && <span className="pricing-card__tag">{plan.tag}</span>}
              <div className="fw-700">{plan.label}</div>
              <div className="pricing-card__price">
                {formatINR(plan.price)}{' '}
                <span>/ {plan.duration.split(' ')[0]} {plan.duration.split(' ')[1] === 'days' ? 'days' : ''}</span>
              </div>
              <div className="text-xs text-sec">{plan.duration}</div>
              <a
                className="btn btn--primary btn--block mt-4"
                href={buyUrl(plan)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Buy via WhatsApp
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Data Backup (SET-06) */}
      <section className="form-section">
        <div className="form-section__head">
          <DatabaseBackup />
          <h3>Data &amp; Backup</h3>
        </div>
        <div className="text-sm text-sec mb-4">
          Export a full JSON backup of all jobs, products, settings, and license
          data. Restore replaces all current data. <strong>Theme is not included</strong> —
          it stays as a local preference.
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <button className="btn btn--primary" onClick={onExport}>
            <Download size={16} /> Export Backup
          </button>
          <button
            className="btn btn--ghost"
            onClick={() => fileRef.current?.click()}
          >
            <Upload size={16} /> Import &amp; Restore
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={onFilePicked}
            className="hidden"
          />
        </div>
        {formattedBackup && (
          <div className="text-xs text-sec mt-4">
            Last backup: <strong>{formattedBackup}</strong>
          </div>
        )}
      </section>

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
              <button
                className="btn btn--ghost"
                onClick={() => setConfirmRestore(null)}
              >
                Cancel
              </button>
              <button className="btn btn--danger" onClick={onRestoreConfirm}>
                Restore &amp; Replace
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
