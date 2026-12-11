/**
 * backupService — JSON backup export / import / validate / restore.
 * See PRD §6.9.
 */

import type { BackupData, BackupValidationResult } from '../types'
import {
  getAccounts,
  getInstallationId,
  getJobs,
  getLicenseKey,
  getPassword,
  getPrintedInvoices,
  getProducts,
  getSettings,
  setAccounts,
  setDeactivationCode,
  setInstallationId,
  setLastBackupTime,
  setLicenseRevoked,
  setProducts,
  setSettings,
  setJobs,
  setLicenseKey,
  setPrintedInvoices,
} from './storageService.ts'

export const APP_NAME = 'ARS Computer Repair Service'
export const BACKUP_VERSION = '1.0.0'

// ─────────────────────────────────────────────────────────────────────────────
// Build a backup object from current localStorage state.
// ─────────────────────────────────────────────────────────────────────────────

export function buildBackup(): BackupData {
  return {
    version: BACKUP_VERSION,
    timestamp: new Date().toISOString(),
    appName: APP_NAME,
    data: {
      repair_jobs: getJobs(),
      products: getProducts(),
      settings: { ...getSettings(), demo_password: '' },
      license: {
        installation_id: getInstallationId() ?? '',
        license_key: getLicenseKey(),
        printed_invoices: getPrintedInvoices(),
      },
      accounts: getAccounts(),
    },
  }
}

/** Filename: `ARS-Backup-{YYYY-MM-DD}.json`. */
export function backupFilename(): string {
  const d = new Date()
  const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`
  return `ARS-Backup-${date}.json`
}

/** Trigger a browser download of the backup JSON (PRD BAK-01). */
export function exportBackup(): void {
  const data = buildBackup()
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = backupFilename()
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  setLastBackupTime(data.timestamp)
}

// ─────────────────────────────────────────────────────────────────────────────
// Validation (PRD BAK-03)
// ─────────────────────────────────────────────────────────────────────────────

export function validateBackup(json: unknown): BackupValidationResult {
  if (typeof json !== 'object' || json === null) {
    return { valid: false, error: 'File is not a valid JSON object.' }
  }
  const obj = json as Partial<BackupData>
  if (typeof obj.version !== 'string') {
    return { valid: false, error: 'Missing or invalid "version" field.' }
  }
  if (obj.appName !== APP_NAME) {
    return {
      valid: false,
      error: `appName mismatch — expected "${APP_NAME}".`,
    }
  }
  const data = obj.data
  if (!data || typeof data !== 'object') {
    return { valid: false, error: 'Missing "data" object.' }
  }
  if (!Array.isArray(data.repair_jobs)) {
    return { valid: false, error: '"data.repair_jobs" must be an array.' }
  }
  if (!Array.isArray(data.products)) {
    return { valid: false, error: '"data.products" must be an array.' }
  }
  if (!data.settings || typeof data.settings !== 'object') {
    return { valid: false, error: 'Missing or invalid "data.settings" object.' }
  }
  if (!data.license || typeof data.license !== 'object') {
    return { valid: false, error: 'Missing or invalid "data.license" object.' }
  }
  return { valid: true, data: obj as BackupData }
}

/** Read & validate a File selected by the user. */
export function readBackupFile(file: File): Promise<BackupValidationResult> {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const json = JSON.parse(String(reader.result))
        resolve(validateBackup(json))
      } catch {
        resolve({ valid: false, error: 'File is not valid JSON.' })
      }
    }
    reader.onerror = () =>
      resolve({ valid: false, error: 'Could not read the file.' })
    reader.readAsText(file)
  })
}

/**
 * Restore a validated backup — replaces all current data (PRD BAK-04).
 * Caller is responsible for confirmation. Caller reloads the page afterward
 * (PRD BAK-05) so all components re-read fresh state.
 */
export function restoreBackup(data: BackupData): void {
  setJobs(data.data.repair_jobs)
  setProducts(data.data.products)
  setSettings({
    ...data.data.settings,
    demo_password: data.data.settings.demo_password || getPassword(),
  })
  if (data.data.license.installation_id) {
    setInstallationId(data.data.license.installation_id)
  }
  setLicenseKey(data.data.license.license_key ?? null)
  setLicenseRevoked(false)
  setDeactivationCode(null)
  setPrintedInvoices(data.data.license.printed_invoices ?? [])
  if (Array.isArray(data.data.accounts)) {
    setAccounts(data.data.accounts)
  }
  setLastBackupTime(new Date().toISOString())
}
