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
} from './storageService.ts'

// ─────────────────────────────────────────────────────────────────────────────
// Embedded ECDSA P-256 PUBLIC key (JWK). The matching private key lives only
// in the admin-only License Issuer Console. Rotating the keypair requires
// regenerating both this constant and the issuer console together.
// ─────────────────────────────────────────────────────────────────────────────
export const ARS_PUBLIC_KEY_JWK: JsonWebKey = {
  kty: 'EC',
  crv: 'P-256',
  x: 'kFB4dhRbTjzJoy8waR3ma2nhfMARL8kIrvGmPXKs6g8',
  y: '1NdRa7jMKennlThbZvBjcVqx9P-dEXqR_5aLu0UHBBM',
}

/** Trial limit: number of unique jobs that may be invoiced in trial mode. */
export const TRIAL_INVOICE_LIMIT = 3

let cachedCryptoKey: CryptoKey | null = null

async function getPublicKey(): Promise<CryptoKey> {
  if (cachedCryptoKey) return cachedCryptoKey
  cachedCryptoKey = await crypto.subtle.importKey(
    'jwk',
    ARS_PUBLIC_KEY_JWK,
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['verify'],
  )
  return cachedCryptoKey
}

// ─────────────────────────────────────────────────────────────────────────────
// Installation ID
// ─────────────────────────────────────────────────────────────────────────────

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

/** Generate an Installation ID: `ARS-INST-XXXX-XXXX-XXXX`. */
export function generateInstallationId(): string {
  return `ARS-INST-${randChunk(4)}-${randChunk(4)}-${randChunk(4)}`
}

/** Get or lazily create the Installation ID for this machine. */
export function ensureInstallationId(): string {
  let id = getInstallationId()
  if (!id) {
    id = generateInstallationId()
    setInstallationId(id)
  }
  return id
}

// ─────────────────────────────────────────────────────────────────────────────
// License key encode / decode
// ─────────────────────────────────────────────────────────────────────────────

/** Decode a Base64 license key into its payload (throws on malformed input). */
export function decodeLicenseKey(key: string): LicensePayload {
  const json = b64decode(key.trim())
  const payload = JSON.parse(json) as Partial<LicensePayload>
  if (
    typeof payload.installationId !== 'string' ||
    typeof payload.expiry !== 'number' ||
    typeof payload.plan !== 'string' ||
    typeof payload.signature !== 'string'
  ) {
    throw new Error('License key is missing required fields.')
  }
  return payload as LicensePayload
}

type VerifyOutcome =
  | { status: 'valid'; payload: LicensePayload }
  | { status: 'unavailable' | 'invalid' }

async function verifyLicenseDetailed(key: string): Promise<VerifyOutcome> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    return { status: 'unavailable' }
  }
  try {
    const payload = decodeLicenseKey(key)

    // Check 1: installation id match
    const installationId = ensureInstallationId()
    if (payload.installationId !== installationId) {
      return { status: 'invalid' }
    }

    // Check 2: not expired (expiry is a future timestamp)
    if (payload.expiry <= Date.now()) {
      return { status: 'invalid' }
    }

    // Check 3: cryptographic signature valid
    const message = `${payload.installationId}|${payload.expiry}|${payload.plan}`
    const data = new TextEncoder().encode(message)
    const sig = b64decodeToBytes(payload.signature)

    const cryptoKey = await getPublicKey()
    const valid = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      cryptoKey,
      sig,
      data,
    )
    return valid ? { status: 'valid', payload } : { status: 'invalid' }
  } catch {
    return { status: 'invalid' }
  }
}

/**
 * Verify a license key against the public key & current installation.
 * Returns the decoded payload on success, null otherwise.
 * Implements PRD LIC-04 verification checks.
 */
export async function verifyLicenseKey(
  key: string,
): Promise<LicensePayload | null> {
  const res = await verifyLicenseDetailed(key)
  return res.status === 'valid' ? res.payload : null
}

function b64decodeToBytes(b64: string): Uint8Array {
  const binary = atob(b64.trim())
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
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
    const res = await verifyLicenseDetailed(savedKey)
    if (res.status === 'valid') {
      return {
        status: 'licensed',
        payload: res.payload,
        installationId,
        printedCount,
        trialLimit: TRIAL_INVOICE_LIMIT,
      }
    }
    // Only clear key if verification actually ran and rejected it; never wipe on
    // insecure HTTP LAN origins where crypto.subtle is unavailable.
    if (res.status === 'invalid') {
      setLicenseKey(null)
    }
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
  const res = await verifyLicenseDetailed(key)
  if (res.status === 'unavailable') {
    return {
      ok: false,
      error: 'HTTPS or localhost is required to verify a license key.',
    }
  }
  if (res.status !== 'valid') {
    return {
      ok: false,
      error:
        'Invalid license key. Check that it matches this Installation ID and has not expired.',
    }
  }
  setLicenseKey(key.trim())
  // Activating a fresh key un-revokes the machine & clears old deactivation code.
  setLicenseRevoked(false)
  setDeactivationCode(null)
  return { ok: true, payload: res.payload }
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
