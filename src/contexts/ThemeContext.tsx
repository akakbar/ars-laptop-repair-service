/**
 * ThemeContext — visual theme management (PRD §6.10).
 * Applies a live `data-theme` attribute on <html>; persists to localStorage.
 * `auto-system` follows the OS prefers-color-scheme media query.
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
import type { ThemeName } from '../types'
import { getTheme, setTheme as persistTheme } from '../services/storageService'

interface ThemeContextValue {
  theme: ThemeName
  /** The concrete theme currently applied (auto-system resolved). */
  resolvedTheme: 'elite-light' | 'premium-dark'
  setTheme: (t: ThemeName) => void
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined)

function systemPrefersDark(): boolean {
  return (
    window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true
  )
}

function resolveTheme(t: ThemeName): 'elite-light' | 'premium-dark' {
  if (t === 'auto-system') return systemPrefersDark() ? 'premium-dark' : 'elite-light'
  if (t === 'elite-light') return 'elite-light'
  // All other themes (premium-dark, deep-amoled, cyber-neon, soft-pastel) are
  // applied verbatim — resolution only collapses auto-system.
  return 'premium-dark'
}

/** Concrete data-theme to write to <html>. */
function dataThemeFor(t: ThemeName): string {
  if (t === 'auto-system') return resolveTheme(t)
  return t
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeName>(() => getTheme())

  const apply = useCallback((t: ThemeName) => {
    document.documentElement.setAttribute('data-theme', dataThemeFor(t))
  }, [])

  useEffect(() => {
    apply(theme)
  }, [theme, apply])

  // React to OS color-scheme changes when on auto-system.
  useEffect(() => {
    if (theme !== 'auto-system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = () => apply('auto-system')
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [theme, apply])

  const setTheme = useCallback((t: ThemeName) => {
    setThemeState(t)
    persistTheme(t)
  }, [])

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, resolvedTheme: resolveTheme(theme), setTheme }),
    [theme, setTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}
