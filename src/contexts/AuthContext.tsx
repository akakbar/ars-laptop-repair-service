/**
 * AuthContext — local password-based authentication (PRD §6.1).
 * Session persisted to localStorage key `demo_session`.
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
import { getPassword, getSession, setSession } from '../services/storageService'

interface AuthContextValue {
  isAuthenticated: boolean
  /** Returns true if the password matched. Includes a simulated 300ms delay. */
  login: (password: string) => Promise<boolean>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() =>
    getSession(),
  )

  // Keep storage in sync if another tab logs in/out.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'demo_session') setIsAuthenticated(getSession())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const login = useCallback(async (password: string): Promise<boolean> => {
    // Simulated UX delay (PRD AUTH-07).
    await new Promise((r) => setTimeout(r, 300))
    const ok = password === getPassword()
    if (ok) {
      setSession(true)
      setIsAuthenticated(true)
    }
    return ok
  }, [])

  const logout = useCallback(() => {
    setSession(false)
    setIsAuthenticated(false)
  }, [])

  const value = useMemo(
    () => ({ isAuthenticated, login, logout }),
    [isAuthenticated, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
