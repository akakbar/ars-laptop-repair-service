/**
 * AuthContext — offline authentication state (session + currentUser in localStorage).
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
import {
  authenticateAccount,
  registerAccount,
  type AuthResult,
  type RegisterInput,
} from '../services/authService'
import {
  getCurrentUser,
  getSession,
  KEYS,
  setCurrentUser,
  setSession,
} from '../services/storageService'

interface AuthContextValue {
  isAuthenticated: boolean
  currentUser: AuthUser | null
  login: (identifier: string, password: string) => Promise<AuthResult>
  register: (input: RegisterInput) => Promise<AuthResult>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() =>
    getSession(),
  )
  const [currentUser, setCurrentUserState] = useState<AuthUser | null>(() =>
    getCurrentUser(),
  )

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEYS.SESSION) setIsAuthenticated(getSession())
      if (e.key === KEYS.CURRENT_USER) setCurrentUserState(getCurrentUser())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const applySession = useCallback((user: AuthUser) => {
    setSession(true)
    setCurrentUser(user)
    setIsAuthenticated(true)
    setCurrentUserState(user)
  }, [])

  const login = useCallback(
    async (identifier: string, password: string): Promise<AuthResult> => {
      await new Promise((r) => setTimeout(r, 250))
      const res = await authenticateAccount(identifier, password)
      if (res.ok && res.user) applySession(res.user)
      return res
    },
    [applySession],
  )

  const register = useCallback(
    async (input: RegisterInput): Promise<AuthResult> => {
      await new Promise((r) => setTimeout(r, 250))
      const res = await registerAccount(input)
      if (res.ok && res.user) applySession(res.user)
      return res
    },
    [applySession],
  )

  const logout = useCallback(() => {
    setSession(false)
    setCurrentUser(null)
    setIsAuthenticated(false)
    setCurrentUserState(null)
  }, [])

  const value = useMemo(
    () => ({ isAuthenticated, currentUser, login, register, logout }),
    [isAuthenticated, currentUser, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
