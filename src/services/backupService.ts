/**
 * backupService — JSON backup export / import / validate / restore (Supabase).
 */

import type { BackupData, BackupValidationResult } from '../types'
import { supabase } from '../lib/supabase'
import {
  getInstallationId,
  getLicenseKey,
  getPrintedInvoices,
  setDeactivationCode,
  setInstallationId,
  setLastBackupTime,
  setLicenseKey,
  setLicenseRevoked,
  setPrintedInvoices,
} from './storageService'
import { getAllJobsSorted } from './repairService'
import { getAllProducts } from './productService'
import { getSettings, setSettings } from './settingsService'

export const APP_NAME = 'ARS Computer Repair Service'
const ACCEPTED_APP_NAMES = new Set([APP_NAME, 'ARS Laptop Repair Service'])
export const BACKUP_VERSION = '1.0.0'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function ensureUuid(id: string | undefined, map: Map<string, string>): string {
  if (id && UUID_RE.test(id)) return id
  if (id && map.has(id)) return map.get(id)!
  const fresh = crypto.randomUUID()
  if (id) map.set(id, fresh)
  return fresh
}

export async function buildBackup(): Promise<BackupData> {
  const [jobs, products, settings] = await Promise.all([
    getAllJobsSorted(),
    getAllProducts(),
    getSettings(),
  ])

  return {
    version: BACKUP_VERSION,
    timestamp: new Date().toISOString(),
    appName: APP_NAME,
    data: {
      repair_jobs: jobs,
      products,
      settings: { ...settings, demo_password: '' },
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
  setTimeout(() => URL.revokeObjectURL(url), 1000)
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
  if (typeof obj.appName !== 'string' || !ACCEPTED_APP_NAMES.has(obj.appName)) {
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
  const { error: delPartsErr } = await supabase
    .from('job_products')
    .delete()
    .not('id', 'is', null)
  if (delPartsErr) throw new Error('Failed to clear job parts: ' + delPartsErr.message)

  const { error: delJobsErr } = await supabase
    .from('repair_jobs')
    .delete()
    .not('id', 'is', null)
  if (delJobsErr) throw new Error('Failed to clear repair jobs: ' + delJobsErr.message)

  const { error: delProdErr } = await supabase
    .from('products')
    .delete()
    .not('id', 'is', null)
  if (delProdErr) throw new Error('Failed to clear products: ' + delProdErr.message)

  const productIdMap = new Map<string, string>()
  const validProductIds = new Set<string>()
  const productsToInsert = data.data.products.map((p) => {
    const id = ensureUuid(p.id, productIdMap)
    validProductIds.add(id)
    return {
      id,
      name: p.name,
      standard_price: Number(p.standard_price) || 0,
      stock_level: Number(p.stock_level) || 0,
      min_stock_alert: Number(p.min_stock_alert) || 0,
      created_at: p.created_at,
    }
  })

  if (productsToInsert.length > 0) {
    const { error } = await supabase.from('products').insert(productsToInsert)
    if (error) throw new Error('Failed to restore products: ' + error.message)
  }

  const jobIdMap = new Map<string, string>()
  const jobsToInsert = data.data.repair_jobs.map((j) => {
    const id = ensureUuid(j.id, jobIdMap)
    return {
      id,
      job_id: j.job_id,
      client_name: j.client_name,
      mobile_number: j.mobile_number,
      address: j.address ?? null,
      device_type: j.device_type,
      device_brand: j.device_brand,
      device_model: j.device_model,
      serial_number: j.serial_number ?? null,
      repair_issue: j.repair_issue,
      repair_notes: j.repair_notes ?? null,
      status: j.status,
      repair_charge: Number(j.repair_charge) || 0,
      payment_status: j.payment_status,
      advance_paid: Number(j.advance_paid) || 0,
      created_at: j.created_at,
      updated_at: j.updated_at,
    }
  })

  if (jobsToInsert.length > 0) {
    const { error } = await supabase.from('repair_jobs').insert(jobsToInsert)
    if (error) throw new Error('Failed to restore repair jobs: ' + error.message)
  }

  const jpIdMap = new Map<string, string>()
  const jobProductsToInsert = data.data.repair_jobs.flatMap((j) => {
    const mappedJobId = ensureUuid(j.id, jobIdMap)
    return (j.job_products ?? []).map((jp) => {
      const candidatePid = jp.product_id
        ? UUID_RE.test(jp.product_id)
          ? jp.product_id
          : productIdMap.get(jp.product_id) ?? null
        : null
      return {
        id: ensureUuid(jp.id, jpIdMap),
        job_id: mappedJobId,
        product_id: candidatePid && validProductIds.has(candidatePid) ? candidatePid : null,
        name: jp.name,
        price: Number(jp.price) || 0,
        quantity: Number(jp.quantity) || 1,
      }
    })
  })

  if (jobProductsToInsert.length > 0) {
    const { error } = await supabase.from('job_products').insert(jobProductsToInsert)
    if (error) throw new Error('Failed to restore job parts: ' + error.message)
  }

  await setSettings(data.data.settings)

  if (data.data.license.installation_id) {
    setInstallationId(data.data.license.installation_id)
  }
  setLicenseKey(data.data.license.license_key ?? null)
  setLicenseRevoked(false)
  setDeactivationCode(null)
  setPrintedInvoices(data.data.license.printed_invoices ?? [])
  setLastBackupTime(new Date().toISOString())
}
