import type { BackupData, BackupValidationResult } from '../types'
import {
  getInstallationId,
  getLicenseKey,
  getPrintedInvoices,
  setInstallationId,
  setLastBackupTime,
  setLicenseKey,
  setPrintedInvoices,
} from './storageService'
import { getAllJobsSorted, deleteJob } from './repairService'
import { getAllProducts, deleteProduct } from './productService'
import { getSettings, setSettings } from './settingsService'
import { supabase } from '../lib/supabase'

export const APP_NAME = 'ARS Laptop Repair Service'
export const BACKUP_VERSION = '1.0.0'

export async function buildBackup(): Promise<BackupData> {
  const [jobs, products, settings] = await Promise.all([
    getAllJobsSorted(),
    getAllProducts(),
    getSettings()
  ])

  return {
    version: BACKUP_VERSION,
    timestamp: new Date().toISOString(),
    appName: APP_NAME,
    data: {
      repair_jobs: jobs,
      products: products,
      settings: settings,
      license: {
        installation_id: getInstallationId() ?? '',
        license_key: getLicenseKey(),
        printed_invoices: getPrintedInvoices(),
      },
    },
  }
}

export function backupFilename(): string {
  const d = new Date()
  const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`
  return `ARS-Backup-${date}.json`
}

export async function exportBackup(): Promise<void> {
  const data = await buildBackup()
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
  URL.revokeObjectURL(url)
  setLastBackupTime(data.timestamp)
}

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
  return { valid: true, data: obj as BackupData }
}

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

export async function restoreBackup(data: BackupData): Promise<void> {
  // Clear existing
  const currentJobs = await getAllJobsSorted()
  for (const job of currentJobs) {
    await deleteJob(job.id)
  }
  
  const currentProducts = await getAllProducts()
  for (const p of currentProducts) {
    await deleteProduct(p.id)
  }

  // Insert restored products with original IDs
  if (data.data.products.length > 0) {
    await supabase.from('products').insert(data.data.products)
  }

  // Insert restored jobs with original IDs
  const jobsToInsert = data.data.repair_jobs.map(j => {
    const { job_products, ...jobFields } = j
    return jobFields
  })
  
  if (jobsToInsert.length > 0) {
    await supabase.from('repair_jobs').insert(jobsToInsert)
  }

  // Insert job products
  const jobProductsToInsert = data.data.repair_jobs.flatMap(j => j.job_products || [])
  if (jobProductsToInsert.length > 0) {
    await supabase.from('job_products').insert(jobProductsToInsert)
  }

  await setSettings(data.data.settings)
  
  if (data.data.license.installation_id) {
    setInstallationId(data.data.license.installation_id)
  }
  setLicenseKey(data.data.license.license_key ?? null)
  setPrintedInvoices(data.data.license.printed_invoices ?? [])
  setLastBackupTime(new Date().toISOString())
}
