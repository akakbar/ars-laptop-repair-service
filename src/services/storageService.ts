/**
 * storageService — the single abstraction over localStorage.
 * Every other service reads/writes through here so keys & fallbacks are
 * defined in exactly one place. See PRD §7.5 for the key map.
 */

import type {
  AuthUser,
  LocalAccount,
  Product,
  RepairJob,
  ShopSettings,
  ThemeName,
} from '../types'

// ─────────────────────────────────────────────────────────────────────────────
// localStorage key map (PRD §7.5)
// ─────────────────────────────────────────────────────────────────────────────
export const KEYS = {
  SESSION: 'demo_session',
  PASSWORD: 'demo_password',
  REPAIR_JOBS: 'demo_repair_jobs',
  PRODUCTS: 'demo_products',
  OWNER_NAME: 'owner_name',
  SHOP_NAME: 'shop_name',
  SHOP_CONTACT: 'shop_contact',
  SHOP_EMAIL: 'shop_email',
  SHOP_ADDRESS: 'shop_address',
  INSTALLATION_ID: 'ars_installation_id',
  LICENSE_KEY: 'ars_license_key',
  LICENSE_REVOKED: 'ars_license_revoked',
  PRINTED_INVOICES: 'ars_printed_invoices',
  DEACTIVATION_CODE: 'ars_deactivation_code',
  THEME: 'ars_theme',
  LAST_BACKUP_TIME: 'last_backup_time',
  ACCOUNTS: 'ars_accounts',
  CURRENT_USER: 'ars_current_user',
  JOB_SEQ: 'ars_job_seq',
} as const

// ─────────────────────────────────────────────────────────────────────────────
// Defaults
// ─────────────────────────────────────────────────────────────────────────────
export const DEFAULT_SETTINGS: ShopSettings = {
  owner_name: 'Mechanic',
  shop_name: 'Computer Repair Shop',
  shop_contact: '',
  shop_email: '',
  shop_address: '',
  demo_password: 'password',
}

export const DEFAULT_THEME: ThemeName = 'premium-dark'

// ─────────────────────────────────────────────────────────────────────────────
// Raw primitive helpers (with graceful error handling — PRD REL-01/REL-02)
// ─────────────────────────────────────────────────────────────────────────────

/** Read a raw string value. Returns null if missing or unreadable. */
export function getRaw(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function notifyStorageError(): void {
  if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ars:storage-error'))
  }
}

/** Write a raw string value. Returns false and notifies on quota/write error. */
export function setRaw(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    notifyStorageError()
    return false
  }
}

/** Remove a key. */
export function removeRaw(key: string): void {
  try {
    localStorage.removeItem(key)
  } catch {
    /* no-op */
  }
}

/**
 * Read & JSON-parse a value. Falls back to `fallback` on any error
 * (missing key, malformed JSON) — implements PRD REL-02.
 */
export function getJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

/** JSON-stringify & write. Returns false and notifies on quota/write error. */
export function setJSON(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    notifyStorageError()
    return false
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Typed domain accessors
// ─────────────────────────────────────────────────────────────────────────────

// Session / auth
export function getSession(): boolean {
  return getRaw(KEYS.SESSION) === 'true'
}
export function setSession(active: boolean): void {
  setRaw(KEYS.SESSION, active ? 'true' : 'false')
}

// Offline accounts
export function getAccounts(): LocalAccount[] {
  const list = getJSON<LocalAccount[]>(KEYS.ACCOUNTS, [])
  return Array.isArray(list) ? list : []
}
export function setAccounts(accounts: LocalAccount[]): void {
  setJSON(KEYS.ACCOUNTS, accounts)
}
export function getCurrentUser(): AuthUser | null {
  return getJSON<AuthUser | null>(KEYS.CURRENT_USER, null)
}
export function setCurrentUser(user: AuthUser | null): void {
  if (user === null) removeRaw(KEYS.CURRENT_USER)
  else setJSON(KEYS.CURRENT_USER, user)
}

// Password
export function getPassword(): string {
  return getRaw(KEYS.PASSWORD) ?? DEFAULT_SETTINGS.demo_password
}
export function setPassword(pw: string): void {
  setRaw(KEYS.PASSWORD, pw)
}

// Repair jobs
export function getJobs(): RepairJob[] {
  const jobs = getJSON<RepairJob[]>(KEYS.REPAIR_JOBS, [])
  return Array.isArray(jobs) ? jobs : []
}
export function setJobs(jobs: RepairJob[]): void {
  setJSON(KEYS.REPAIR_JOBS, jobs)
}

// Products
export function getProducts(): Product[] {
  const products = getJSON<Product[]>(KEYS.PRODUCTS, [])
  return Array.isArray(products) ? products : []
}
export function setProducts(products: Product[]): void {
  setJSON(KEYS.PRODUCTS, products)
}

// Shop settings
export function getSettings(): ShopSettings {
  return {
    owner_name: getRaw(KEYS.OWNER_NAME) ?? DEFAULT_SETTINGS.owner_name,
    shop_name: getRaw(KEYS.SHOP_NAME) ?? DEFAULT_SETTINGS.shop_name,
    shop_contact: getRaw(KEYS.SHOP_CONTACT) ?? '',
    shop_email: getRaw(KEYS.SHOP_EMAIL) ?? '',
    shop_address: getRaw(KEYS.SHOP_ADDRESS) ?? '',
    demo_password: getPassword(),
  }
}

export function setSettings(settings: ShopSettings): void {
  setRaw(KEYS.OWNER_NAME, settings.owner_name)
  setRaw(KEYS.SHOP_NAME, settings.shop_name)
  setRaw(KEYS.SHOP_CONTACT, settings.shop_contact)
  setRaw(KEYS.SHOP_EMAIL, settings.shop_email)
  setRaw(KEYS.SHOP_ADDRESS, settings.shop_address)
  setPassword(settings.demo_password)
}

// Theme
export function getTheme(): ThemeName {
  const t = getRaw(KEYS.THEME) as ThemeName | null
  return t ?? DEFAULT_THEME
}
export function setTheme(theme: ThemeName): void {
  setRaw(KEYS.THEME, theme)
}

// License
export function getLicenseKey(): string | null {
  return getRaw(KEYS.LICENSE_KEY)
}
export function setLicenseKey(key: string | null): void {
  if (key === null) removeRaw(KEYS.LICENSE_KEY)
  else setRaw(KEYS.LICENSE_KEY, key)
}

export function isLicenseRevoked(): boolean {
  return getRaw(KEYS.LICENSE_REVOKED) === 'true'
}
export function setLicenseRevoked(revoked: boolean): void {
  setRaw(KEYS.LICENSE_REVOKED, revoked ? 'true' : 'false')
}

export function getPrintedInvoices(): string[] {
  const arr = getJSON<string[]>(KEYS.PRINTED_INVOICES, [])
  return Array.isArray(arr) ? arr : []
}
export function setPrintedInvoices(ids: string[]): void {
  setJSON(KEYS.PRINTED_INVOICES, ids)
}

export function getDeactivationCode(): string | null {
  return getRaw(KEYS.DEACTIVATION_CODE)
}
export function setDeactivationCode(code: string | null): void {
  if (code === null) removeRaw(KEYS.DEACTIVATION_CODE)
  else setRaw(KEYS.DEACTIVATION_CODE, code)
}

// Installation ID
export function getInstallationId(): string | null {
  return getRaw(KEYS.INSTALLATION_ID)
}
export function setInstallationId(id: string): void {
  setRaw(KEYS.INSTALLATION_ID, id)
}

// Job sequence high-water mark per year
export function getJobSeqMap(): Record<string, number> {
  const map = getJSON<Record<string, number>>(KEYS.JOB_SEQ, {})
  return map && typeof map === 'object' ? map : {}
}
export function setJobSeqMap(map: Record<string, number>): boolean {
  return setJSON(KEYS.JOB_SEQ, map)
}

// Backup timestamp
export function getLastBackupTime(): string | null {
  return getRaw(KEYS.LAST_BACKUP_TIME)
}
export function setLastBackupTime(iso: string): void {
  setRaw(KEYS.LAST_BACKUP_TIME, iso)
}

// ─────────────────────────────────────────────────────────────────────────────
// Misc helpers shared across services
// ─────────────────────────────────────────────────────────────────────────────

/** `{timestamp}-{random7}` style internal id generator. */
export function makeInternalId(prefix = ''): string {
  const rand = Math.random().toString(36).slice(2, 9)
  return `${prefix}${Date.now()}-${rand}`
}

/**
 * Unicode-safe Base64 encode/decode.
 * Standard `btoa`/`atob` choke on non-ASCII (e.g. emoji or Devanagari in
 * clientDetails). We go via UTF-8 bytes so any string survives a round trip.
 */
export function b64encode(str: string): string {
  const bytes = new TextEncoder().encode(str)
  let binary = ''
  bytes.forEach((b) => {
    binary += String.fromCharCode(b)
  })
  return btoa(binary)
}

export function b64decode(b64: string): string {
  const binary = atob(b64)
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}
