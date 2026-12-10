/**
 * authService — offline localStorage user registration & credential verification.
 * Designed so the underlying storage/hash calls can be swapped for an online API later.
 */

import type { AuthUser, LocalAccount } from '../types'
import {
  b64encode,
  DEFAULT_SETTINGS,
  getAccounts,
  getCurrentUser,
  getPassword,
  getSettings,
  makeInternalId,
  setAccounts,
  setPassword,
} from './storageService.ts'

export interface RegisterInput {
  username: string
  email: string
  password: string
}

export interface AuthResult {
  ok: boolean
  user?: AuthUser
  error?: string
}

const USERNAME_RE = /^[a-zA-Z0-9._-]{3,32}$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function makeSalt(): string {
  const bytes = new Uint8Array(12)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Hash password with per-account salt via Web Crypto SHA-256. */
export async function hashPassword(password: string, salt: string): Promise<string> {
  const input = `${salt}:${password}`
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input))
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')
  }
  // shortcut: fallback when crypto.subtle is unavailable on plain HTTP LAN origins
  return `b64:${b64encode(input)}`
}

function toAuthUser(acc: LocalAccount): AuthUser {
  return { id: acc.id, username: acc.username, email: acc.email }
}

/** Register a new offline account with username, email, or both. */
export async function registerAccount(input: RegisterInput): Promise<AuthResult> {
  const username = input.username.trim()
  const email = input.email.trim().toLowerCase()
  const password = input.password

  if (!username && !email) {
    return { ok: false, error: 'Enter a username or email address.' }
  }
  if (username && !USERNAME_RE.test(username)) {
    return {
      ok: false,
      error: 'Username must be 3–32 characters (letters, numbers, . _ -).',
    }
  }
  if (email && !EMAIL_RE.test(email)) {
    return { ok: false, error: 'Enter a valid email address.' }
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' }
  }

  const accounts = getAccounts()
  if (
    username &&
    accounts.some((a) => a.username.toLowerCase() === username.toLowerCase())
  ) {
    return { ok: false, error: 'That username is already registered.' }
  }
  if (email && accounts.some((a) => a.email.toLowerCase() === email)) {
    return { ok: false, error: 'That email is already registered.' }
  }

  const salt = makeSalt()
  const passwordHash = await hashPassword(password, salt)
  const account: LocalAccount = {
    id: makeInternalId('usr_'),
    username,
    email,
    passwordHash,
    salt,
    createdAt: new Date().toISOString(),
  }

  setAccounts([...accounts, account])
  return { ok: true, user: toAuthUser(account) }
}

/** Verify credentials against registered offline accounts (or legacy single-password mode when none exist). */
export async function authenticateAccount(
  identifier: string,
  password: string,
): Promise<AuthResult> {
  const id = identifier.trim().toLowerCase()
  if (!id || !password) {
    return { ok: false, error: 'Enter your username/email and password.' }
  }

  const accounts = getAccounts()
  if (accounts.length > 0) {
    const match = accounts.find(
      (a) =>
        (a.username && a.username.toLowerCase() === id) ||
        (a.email && a.email.toLowerCase() === id),
    )
    if (!match) {
      return { ok: false, error: 'Invalid username/email or password.' }
    }
    const hash = await hashPassword(password, match.salt)
    if (hash !== match.passwordHash) {
      return { ok: false, error: 'Invalid username/email or password.' }
    }
    return { ok: true, user: toAuthUser(match) }
  }

  // Legacy fallback when no accounts have been registered yet.
  const settings = getSettings()
  const legacyAllowed = [
    'admin',
    settings.owner_name.trim().toLowerCase(),
    settings.shop_email.trim().toLowerCase(),
  ].filter(Boolean)

  if (legacyAllowed.includes(id) && password === getPassword()) {
    return {
      ok: true,
      user: {
        id: 'legacy-admin',
        username: settings.owner_name || 'admin',
        email: settings.shop_email || '',
      },
    }
  }

  return { ok: false, error: 'Invalid username/email or password.' }
}

/** Check whether legacy default-password access is still active. */
export function hasLegacyDefaultAccess(): boolean {
  return (
    getAccounts().length === 0 &&
    getPassword() === DEFAULT_SETTINGS.demo_password
  )
}

/** Update the signed-in user's password (registered account or legacy fallback). */
export async function updateCurrentPassword(
  currentPassword: string,
  nextPassword: string,
): Promise<{ ok: boolean; error?: string }> {
  const currentUser = getCurrentUser()
  const accounts = getAccounts()

  if (currentUser && currentUser.id !== 'legacy-admin') {
    const idx = accounts.findIndex((a) => a.id === currentUser.id)
    if (idx >= 0) {
      const acc = accounts[idx]
      const currentHash = await hashPassword(currentPassword, acc.salt)
      if (currentHash !== acc.passwordHash) {
        return { ok: false, error: 'Current password is incorrect.' }
      }
      if (nextPassword.length < 6) {
        return { ok: false, error: 'New password must be at least 6 characters.' }
      }
      const nextSalt = makeSalt()
      const nextHash = await hashPassword(nextPassword, nextSalt)
      const updated = [...accounts]
      updated[idx] = { ...acc, salt: nextSalt, passwordHash: nextHash }
      setAccounts(updated)
      return { ok: true }
    }
  }

  if (currentPassword !== getPassword()) {
    return { ok: false, error: 'Current password is incorrect.' }
  }
  if (nextPassword.length < 4) {
    return { ok: false, error: 'New password must be at least 4 characters.' }
  }
  setPassword(nextPassword)
  return { ok: true }
}
