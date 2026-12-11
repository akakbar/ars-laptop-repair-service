/**
 * AuthContext — Supabase Auth session state.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { AuthUser } from '../types'
import { supabase } from '../lib/supabase'
import {
  authenticateAccount,
  registerAccount,
  signOutAccount,
  toAuthUser,
  type AuthResult,
  type RegisterInput,
} from '../services/authService'

interface AuthContextValue {
  isAuthenticated: boolean
  loading: boolean
  currentUser: AuthUser | null
  login: (email: string, password: string) => Promise<AuthResult>
  register: (input: RegisterInput) => Promise<AuthResult>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (!active) return
        setCurrentUser(session?.user ? toAuthUser(session.user) : null)
        setLoading(false)
      })
      .catch(() => {
        if (!active) return
        setCurrentUser(null)
        setLoading(false)
      })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setCurrentUser(session?.user ? toAuthUser(session.user) : null)
      setLoading(false)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const login = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      return authenticateAccount(email, password)
    },
    [],
  )

  const register = useCallback(
    async (input: RegisterInput): Promise<AuthResult> => {
      return registerAccount(input)
    },
    [],
  )

  const logout = useCallback(async () => {
    await signOutAccount()
    setCurrentUser(null)
  }, [])

  const isAuthenticated = Boolean(currentUser)

  const value = useMemo(
    () => ({ isAuthenticated, loading, currentUser, login, register, logout }),
    [isAuthenticated, loading, currentUser, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
