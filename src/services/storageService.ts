/**
 * storageService — browser-local preferences & license state in localStorage.
 * Shop data, jobs, and inventory live in Supabase.
 */

import type { ShopSettings, ThemeName } from '../types'

export const KEYS = {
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
} as const

export const DEFAULT_SETTINGS: ShopSettings = {
  owner_name: 'Mechanic',
  shop_name: 'Computer Repair Shop',
  shop_contact: '',
  shop_email: '',
  shop_address: '',
  demo_password: '',
}

export const DEFAULT_THEME: ThemeName = 'premium-dark'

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

export function setRaw(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    notifyStorageError()
    return false
  }
}

export function removeRaw(key: string): void {
  try {
    localStorage.removeItem(key)
  } catch {
    /* no-op */
  }
}

export function getJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function setJSON(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    notifyStorageError()
    return false
  }
}

/** Cached non-secret shop metadata for instant display (e.g. LoginPage). */
export function getLocalSettingsSnapshot(): ShopSettings {
  return {
    owner_name: getRaw(KEYS.OWNER_NAME) ?? DEFAULT_SETTINGS.owner_name,
    shop_name: getRaw(KEYS.SHOP_NAME) ?? DEFAULT_SETTINGS.shop_name,
    shop_contact: getRaw(KEYS.SHOP_CONTACT) ?? '',
    shop_email: getRaw(KEYS.SHOP_EMAIL) ?? '',
    shop_address: getRaw(KEYS.SHOP_ADDRESS) ?? '',
    demo_password: '',
  }
}

export function cacheLocalSettings(settings: ShopSettings): void {
  setRaw(KEYS.OWNER_NAME, settings.owner_name)
  setRaw(KEYS.SHOP_NAME, settings.shop_name)
  setRaw(KEYS.SHOP_CONTACT, settings.shop_contact)
  setRaw(KEYS.SHOP_EMAIL, settings.shop_email)
  setRaw(KEYS.SHOP_ADDRESS, settings.shop_address)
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

// Backup timestamp
export function getLastBackupTime(): string | null {
  return getRaw(KEYS.LAST_BACKUP_TIME)
}
export function setLastBackupTime(iso: string): void {
  setRaw(KEYS.LAST_BACKUP_TIME, iso)
}

/** `{timestamp}-{random7}` internal id generator for transient UI keys. */
export function makeInternalId(prefix = ''): string {
  const rand = Math.random().toString(36).slice(2, 9)
  return `${prefix}${Date.now()}-${rand}`
}

/** Unicode-safe Base64 encode/decode. */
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
