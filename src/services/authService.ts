/**
 * authService — Supabase Auth wrapper (sign in, sign up, password update).
 */

import type { User } from '@supabase/supabase-js'
import type { AuthUser } from '../types'
import { supabase } from '../lib/supabase'

export interface RegisterInput {
  username: string
  email: string
  password: string
}

export interface AuthResult {
  ok: boolean
  user?: AuthUser
  needsConfirmation?: boolean
  error?: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function toAuthUser(user: User): AuthUser {
  const meta = user.user_metadata as { username?: string } | undefined
  return {
    id: user.id,
    username: meta?.username?.trim() || user.email?.split('@')[0] || 'user',
    email: user.email ?? '',
  }
}

export async function registerAccount(input: RegisterInput): Promise<AuthResult> {
  const username = input.username.trim()
  const email = input.email.trim().toLowerCase()
  const password = input.password

  if (!email || !EMAIL_RE.test(email)) {
    return { ok: false, error: 'Enter a valid email address.' }
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' }
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: username ? { data: { username } } : undefined,
  })

  if (error) {
    return { ok: false, error: error.message }
  }
  if (!data.user) {
    return { ok: false, error: 'Could not create account.' }
  }

  return {
    ok: true,
    user: toAuthUser(data.user),
    needsConfirmation: !data.session,
  }
}

export async function authenticateAccount(
  emailInput: string,
  password: string,
): Promise<AuthResult> {
  const email = emailInput.trim().toLowerCase()
  if (!email || !password) {
    return { ok: false, error: 'Enter your email and password.' }
  }
  if (!EMAIL_RE.test(email)) {
    return { ok: false, error: 'Enter a valid email address.' }
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error || !data.user) {
    return { ok: false, error: error?.message ?? 'Invalid email or password.' }
  }

  return { ok: true, user: toAuthUser(data.user) }
}

export async function signOutAccount(): Promise<void> {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

export async function updateCurrentPassword(
  currentPassword: string,
  nextPassword: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!currentPassword) {
    return { ok: false, error: 'Enter your current password.' }
  }
  if (nextPassword.length < 6) {
    return { ok: false, error: 'New password must be at least 6 characters.' }
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user?.email) {
    return { ok: false, error: 'Session expired. Please sign in again.' }
  }

  // Verify current password before updating.
  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: currentPassword,
  })
  if (verifyError) {
    return { ok: false, error: 'Current password is incorrect.' }
  }

  const { error: updateError } = await supabase.auth.updateUser({
    password: nextPassword,
  })
  if (updateError) {
    return { ok: false, error: updateError.message }
  }

  return { ok: true }
}
