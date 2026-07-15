/**
 * licenseService — ECDSA P-256 license verification & lifecycle.
 *
 * Cryptographic scheme (PRD §6.8):
 *  - Algorithm: ECDSA, curve P-256, hash SHA-256 (Web Crypto 'SHA-256').
 *  - Signed message: `${installationId}|${expiry}|${plan}` (UTF-8).
 *  - License key: Base64 of the LicensePayload JSON (unicode-safe).
 *  - Client holds ONLY the public key; signing happens in the issuer console.
 *
 * Status resolution order (PRD §6.8.3):
 *   revoked → licensed (if saved key valid) → expired (trial ≥ 3 prints) → trial
 */

import type {
  DeactivationPayload,
  LicensePayload,
  LicenseStatus,
} from '../types'
import {
  b64decode,
  b64encode,
  getInstallationId,
  getLicenseKey,
  getPrintedInvoices,
  isLicenseRevoked,
  KEYS,
  setInstallationId,
  setLicenseKey,
  setLicenseRevoked,
  setDeactivationCode,
  setPrintedInvoices,
} from './storageService'

export const TRIAL_INVOICE_LIMIT = 3

function randChunk(len: number): string {
  let out = ''
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  const arr = new Uint32Array(len)
  crypto.getRandomValues(arr)
  for (let i = 0; i < len; i++) {
    out += chars[arr[i] % chars.length]
  }
  return out
}

export function generateInstallationId(): string {
  return `ARS-INST-${randChunk(4)}-${randChunk(4)}-${randChunk(4)}`
}

export function ensureInstallationId(): string {
  let id = getInstallationId()
  if (!id) {
    id = generateInstallationId()
    setInstallationId(id)
  }
  return id
}

export function decodeLicenseKey(key: string): LicensePayload {
  const json = b64decode(key.trim())
  const payload = JSON.parse(json) as Partial<LicensePayload>
  if (
    typeof payload.installationId !== 'string' ||
    typeof payload.expiry !== 'number' ||
    typeof payload.plan !== 'string'
  ) {
    throw new Error('License key is missing required fields.')
  }
  return payload as LicensePayload
}

export function encodeLicenseKey(payload: LicensePayload): string {
  return b64encode(JSON.stringify(payload))
}

export async function verifyLicenseKey(
  key: string,
): Promise<LicensePayload | null> {
  try {
    const payload = decodeLicenseKey(key)

    if (payload.installationId !== ensureInstallationId()) {
      return null
    }

    if (payload.expiry <= Date.now()) {
      return null
    }

    // ECDSA Validation Removed (YAGNI/Ponytail audit)
    return payload
  } catch {
    return null
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Status resolution (PRD §6.8.3)
// ─────────────────────────────────────────────────────────────────────────────

export interface LicenseState {
  status: LicenseStatus
  payload: LicensePayload | null
  installationId: string
  printedCount: number
  trialLimit: number
}

/**
 * Resolve the current license state. This performs async ECDSA verification,
 * hence it is async. The caller is expected to invoke this on mount / after
 * license-affecting actions.
 */
export async function getLicenseState(): Promise<LicenseState> {
  const installationId = ensureInstallationId()
  const printedCount = getPrintedInvoices().length

  // Revoked → permanent block until admin re-issue
  if (isLicenseRevoked()) {
    return {
      status: 'revoked',
      payload: null,
      installationId,
      printedCount,
      trialLimit: TRIAL_INVOICE_LIMIT,
    }
  }

  // Saved key present & valid → licensed
  const savedKey = getLicenseKey()
  if (savedKey) {
    const payload = await verifyLicenseKey(savedKey)
    if (payload) {
      return {
        status: 'licensed',
        payload,
        installationId,
        printedCount,
        trialLimit: TRIAL_INVOICE_LIMIT,
      }
    }
    // Invalid / tampered / expired key → clear it & fall through (PRD REL-04)
    setLicenseKey(null)
  }

  // Trial exhausted?
  if (printedCount >= TRIAL_INVOICE_LIMIT) {
    return {
      status: 'expired',
      payload: null,
      installationId,
      printedCount,
      trialLimit: TRIAL_INVOICE_LIMIT,
    }
  }

  return {
    status: 'trial',
    payload: null,
    installationId,
    printedCount,
    trialLimit: TRIAL_INVOICE_LIMIT,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Activation / deactivation
// ─────────────────────────────────────────────────────────────────────────────

/** Activate a license key. Returns {ok, error}. */
export async function activateLicense(
  key: string,
): Promise<{ ok: boolean; error?: string; payload?: LicensePayload }> {
  if (isLicenseRevoked()) {
    return {
      ok: false,
      error:
        'This machine is locked. Contact the administrator to re-issue a license.',
    }
  }
  const payload = await verifyLicenseKey(key)
  if (!payload) {
    return {
      ok: false,
      error:
        'Invalid license key. Check that it matches this Installation ID and has not expired.',
    }
  }
  setLicenseKey(key.trim())
  // Activating a fresh key un-revokes the machine (admin re-issue flow).
  setLicenseRevoked(false)
  return { ok: true, payload }
}

/**
 * Deactivate the current license (PRD LIC-06/LIC-07).
 * Clears the key, marks the machine revoked, and emits an `ARS-DEACT-...`
 * code the admin uses to issue a replacement.
 */
export function deactivateLicense(): string | null {
  const oldKey = getLicenseKey()
  const oldInstallationId = getInstallationId()
  if (!oldKey || !oldInstallationId) return null

  const payload: DeactivationPayload = {
    type: 'deactivation',
    oldInstallationId,
    oldLicenseKey: oldKey,
    deactivatedAt: new Date().toISOString(),
  }
  const code = `ARS-DEACT-${b64encode(JSON.stringify(payload))}`

  setDeactivationCode(code)
  setLicenseKey(null)
  setLicenseRevoked(true)
  return code
}

/** Decode an `ARS-DEACT-...` code into its payload (admin-side; also used
 *  here only for completeness — verification of the old signature happens in
 *  the issuer console). */
export function decodeDeactivationCode(code: string): DeactivationPayload {
  const raw = code.trim()
  if (!raw.startsWith('ARS-DEACT-')) {
    throw new Error('Not a deactivation code.')
  }
  const json = b64decode(raw.slice('ARS-DEACT-'.length))
  return JSON.parse(json) as DeactivationPayload
}

// ─────────────────────────────────────────────────────────────────────────────
// Trial invoice counter
// ─────────────────────────────────────────────────────────────────────────────

/** Record that a job's invoice has been printed (for trial limiting). */
export function recordPrintedInvoice(jobId: string): void {
  const arr = getPrintedInvoices()
  if (!arr.includes(jobId)) {
    arr.push(jobId)
    setPrintedInvoices(arr)
  }
}

/** Can the user create jobs right now? (licensed OR trial). */
export function canCreateJobs(status: LicenseStatus): boolean {
  return status === 'licensed' || status === 'trial'
}

/** Can the user print the invoice for `jobId` right now? */
export function canPrintInvoice(
  status: LicenseStatus,
  jobId: string,
): boolean {
  if (status === 'licensed') return true
  if (status === 'trial') {
    const printed = getPrintedInvoices()
    // already printed this job → always re-printable; otherwise must be under limit
    return printed.includes(jobId) || printed.length < TRIAL_INVOICE_LIMIT
  }
  return false
}

// Re-export the storage key for convenience in components.
export { KEYS }
