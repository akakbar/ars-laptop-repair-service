/**
 * LoginPage — modern split-panel Sign In & Offline Account Registration.
 */

import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  AtSign,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Mail,
  User,
  UserPlus,
  Wrench,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../contexts/AuthContext'
import { hasLegacyDefaultAccess } from '../services/authService'
import { DEFAULT_SETTINGS, getSettings } from '../services/storageService'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import BrandLogo from '../components/icons/BrandLogo'

type AuthMode = 'login' | 'register'

interface LoginPageProps {
  initialMode?: AuthMode
}

function getPasswordStrength(pw: string): { score: 0 | 1 | 2 | 3; label: string } {
  if (!pw) return { score: 0, label: '' }
  let points = 0
  if (pw.length >= 6) points++
  if (pw.length >= 10 || (/[A-Za-z]/.test(pw) && /\d/.test(pw))) points++
  if (/[^A-Za-z0-9]/.test(pw) && /[A-Z]/.test(pw) && pw.length >= 8) points++
  if (points <= 1) return { score: 1, label: 'Weak' }
  if (points === 2) return { score: 2, label: 'Fair' }
  return { score: 3, label: 'Strong' }
}

export default function LoginPage({ initialMode = 'login' }: LoginPageProps) {
  const { isAuthenticated, login, register } = useAuth()
  const navigate = useNavigate()

  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [identifier, setIdentifier] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [capsLock, setCapsLock] = useState(false)
  const [error, setError] = useState('')
  const [shake, setShake] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    setMode(initialMode)
    setError('')
  }, [initialMode])

  useEffect(() => {
    if (isAuthenticated) navigate('/', { replace: true })
  }, [isAuthenticated, navigate])

  const { shopTitle, showLegacyHint } = useMemo(() => {
    const settings = getSettings()
    const customName = settings.shop_name?.trim()
    return {
      shopTitle:
        customName && customName !== DEFAULT_SETTINGS.shop_name
          ? customName
          : 'ARS Computer Repair Service',
      showLegacyHint: hasLegacyDefaultAccess(),
    }
  }, [])

  const strength = useMemo(() => getPasswordStrength(password), [password])

  const switchMode = (next: AuthMode) => {
    setMode(next)
    setError('')
    setPassword('')
    setConfirmPassword('')
    setShowPassword(false)
    navigate(next === 'register' ? '/register' : '/login', { replace: true })
  }

  const triggerShake = (msg: string) => {
    setError(msg)
    setShake(true)
    toast.error(msg)
    setTimeout(() => setShake(false), 450)
  }

  const handleKeyState = (e: KeyboardEvent<HTMLInputElement>) => {
    setCapsLock(e.getModifierState('CapsLock'))
  }

  const onLoginSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    const res = await login(identifier, password)
    setSubmitting(false)
    if (res.ok) {
      toast.success(`Welcome back, ${res.user?.username || res.user?.email}!`)
      navigate('/', { replace: true })
    } else {
      triggerShake(res.error ?? 'Invalid credentials.')
    }
  }

  const onRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (password !== confirmPassword) {
      triggerShake('Passwords do not match.')
      return
    }
    setSubmitting(true)
    const res = await register({ username, email, password })
    setSubmitting(false)
    if (res.ok) {
      toast.success('Account created!')
      navigate('/', { replace: true })
    } else {
      triggerShake(res.error ?? 'Could not create account.')
    }
  }

  const canSubmitLogin = Boolean(identifier.trim() && password)
  const canSubmitRegister = Boolean(
    (username.trim() || email.trim()) && password && confirmPassword,
  )

  return (
    <div className="auth-page">
      {/* Subtle ambient glow */}
      <div
        className="absolute top-offset left-offset w-500 h-500 rounded-full bg-brand-green opacity-10 blur-3xl pointer-events-none"
        aria-hidden
      />
      <div
        className="absolute bottom-offset right-offset w-600 h-600 rounded-full bg-accent-blue opacity-10 blur-3xl pointer-events-none"
        aria-hidden
      />

      <div className={`auth-shell ${shake ? 'animate-shake' : ''}`}>
        {/* Left brand showcase (desktop) */}
        <aside className="auth-hero" aria-label="Workshop overview">
          <div className="flex-col gap-lg relative z-10">
            <div className="flex items-center gap-sm">
              <BrandLogo size={44} />
              <div className="flex-col">
                <span style={{ fontWeight: 700, fontSize: 16, color: '#ffffff', letterSpacing: '-0.2px' }}>
                  ARS
                </span>
                <span style={{ fontSize: 12, color: 'rgba(255, 255, 255, 0.72)' }}>
                  Service Manager
                </span>
              </div>
            </div>

            <div className="mt-4">
              <h2 className="heading-3" style={{ color: '#ffffff', lineHeight: 1.22 }}>
                {shopTitle}
              </h2>
              <p
                className="text-body-sm mt-2"
                style={{ color: 'rgba(255, 255, 255, 0.78)', lineHeight: 1.6 }}
              >
                Streamlined repair tracking, inventory control, and billing for your service workshop.
              </p>
            </div>
          </div>

          <div className="flex-col gap-sm relative z-10 mt-6">
            <div className="auth-hero__feature">
              <div className="auth-hero__icon">
                <Wrench size={16} />
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>Repair Queue &amp; Parts</div>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.72)' }}>
                  Track intake, diagnostics, stock alerts, and client history.
                </div>
              </div>
            </div>
            <div className="auth-hero__feature">
              <div className="auth-hero__icon">
                <FileText size={16} />
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>Invoices &amp; WhatsApp</div>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.72)' }}>
                  Print clean job invoices and send instant status updates.
                </div>
              </div>
            </div>
            <div className="auth-hero__feature">
              <div className="auth-hero__icon">
                <User size={16} />
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>Client &amp; Device History</div>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.72)' }}>
                  Instant lookup of customer devices, balances, and past jobs.
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Right interactive auth panel */}
        <section className="auth-panel">
          {/* Compact mobile brand header */}
          <div className="auth-mobile-brand">
            <div className="flex items-center gap-sm">
              <BrandLogo size={38} />
              <div>
                <div className="font-bold text-ink" style={{ fontSize: 15, lineHeight: 1.2 }}>
                  {shopTitle}
                </div>
                <div className="text-xs text-muted">Service Manager</div>
              </div>
            </div>
          </div>

          <div>
            <h1 className="heading-3 text-ink">
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h1>
            <p className="text-body-sm text-muted mt-1">
              {mode === 'login'
                ? 'Sign in with your username or email to access your workshop.'
                : 'Register with a username, an email, or both to get started.'}
            </p>
          </div>

          <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => switchMode('login')}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => switchMode('register')}
            >
              Register
            </button>
          </div>

          {mode === 'login' ? (
            <form className="flex-col gap-md" onSubmit={onLoginSubmit} noValidate>
              <div className="field">
                <label htmlFor="login_identifier" className="text-body-sm font-medium text-ink">
                  Username or Email
                </label>
                <div className="auth-input-wrap">
                  <AtSign size={16} className="auth-input-icon" />
                  <Input
                    id="login_identifier"
                    type="text"
                    fullWidth
                    className={`auth-input ${error ? 'border-accent-pink' : ''}`}
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value)
                      if (error) setError('')
                    }}
                    placeholder="username or email@shop.com"
                    autoFocus
                    autoComplete="username"
                  />
                </div>
              </div>

              <div className="field">
                <div className="flex items-center justify-between">
                  <label htmlFor="login_password" className="text-body-sm font-medium text-ink">
                    Password
                  </label>
                  {capsLock && (
                    <span className="text-xs text-semantic-warning-text">Caps Lock is on</span>
                  )}
                </div>
                <div className="auth-input-wrap">
                  <Lock size={16} className="auth-input-icon" />
                  <Input
                    id="login_password"
                    type={showPassword ? 'text' : 'password'}
                    fullWidth
                    className={`auth-input auth-input--pw ${error ? 'border-accent-pink' : ''}`}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value)
                      if (error) setError('')
                    }}
                    onKeyUp={handleKeyState}
                    onKeyDown={handleKeyState}
                    placeholder="Enter your password"
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? 'auth-error' : undefined}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="auth-eye-btn"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {error && (
                <div id="auth-error" className="field-error" role="alert">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                variant="primary"
                className="w-full"
                style={{ padding: '12px 18px', gap: '8px' }}
                disabled={submitting || !canSubmitLogin}
              >
                {submitting ? 'Signing in…' : 'Sign In'}
                {!submitting && <ArrowRight size={16} />}
              </Button>

              {showLegacyHint && (
                <p className="text-xs text-muted text-center">
                  Quick start: sign in with{' '}
                  <code className="font-mono bg-surface-hover px-1 py-0.5 rounded">admin</code> /{' '}
                  <code className="font-mono bg-surface-hover px-1 py-0.5 rounded">password</code>, or{' '}
                  <button
                    type="button"
                    className="text-brand-green-dark font-medium"
                    style={{ textDecoration: 'underline' }}
                    onClick={() => switchMode('register')}
                  >
                    register an account
                  </button>
                  .
                </p>
              )}
            </form>
          ) : (
            <form className="flex-col gap-md" onSubmit={onRegisterSubmit} noValidate>
              <div className="field">
                <label htmlFor="reg_username" className="text-body-sm font-medium text-ink">
                  Username <span className="text-xs text-steel">(optional if email provided)</span>
                </label>
                <div className="auth-input-wrap">
                  <User size={16} className="auth-input-icon" />
                  <Input
                    id="reg_username"
                    type="text"
                    fullWidth
                    className="auth-input"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value)
                      if (error) setError('')
                    }}
                    placeholder="e.g. mechanic_pro"
                    autoFocus
                    autoComplete="username"
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="reg_email" className="text-body-sm font-medium text-ink">
                  Email <span className="text-xs text-steel">(optional if username provided)</span>
                </label>
                <div className="auth-input-wrap">
                  <Mail size={16} className="auth-input-icon" />
                  <Input
                    id="reg_email"
                    type="email"
                    fullWidth
                    className="auth-input"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (error) setError('')
                    }}
                    placeholder="you@repairshop.com"
                    autoComplete="email"
                  />
                </div>
              </div>

              <div className="field">
                <div className="flex items-center justify-between">
                  <label htmlFor="reg_password" className="text-body-sm font-medium text-ink">
                    Password
                  </label>
                  {strength.label && (
                    <span className="text-xs text-steel">{strength.label}</span>
                  )}
                </div>
                <div className="auth-input-wrap">
                  <Lock size={16} className="auth-input-icon" />
                  <Input
                    id="reg_password"
                    type={showPassword ? 'text' : 'password'}
                    fullWidth
                    className="auth-input auth-input--pw"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value)
                      if (error) setError('')
                    }}
                    onKeyUp={handleKeyState}
                    onKeyDown={handleKeyState}
                    placeholder="At least 6 characters"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="auth-eye-btn"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {password && (
                  <div className="auth-strength" aria-hidden>
                    {[1, 2, 3].map((step) => (
                      <div
                        key={step}
                        className={`auth-strength__bar ${
                          strength.score >= step
                            ? strength.score === 1
                              ? 'weak'
                              : strength.score === 2
                                ? 'fair'
                                : 'strong'
                            : ''
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="field">
                <label htmlFor="reg_confirm" className="text-body-sm font-medium text-ink">
                  Confirm Password
                </label>
                <div className="auth-input-wrap">
                  <Lock size={16} className="auth-input-icon" />
                  <Input
                    id="reg_confirm"
                    type={showPassword ? 'text' : 'password'}
                    fullWidth
                    className={`auth-input ${
                      confirmPassword && confirmPassword !== password ? 'border-accent-pink' : ''
                    }`}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value)
                      if (error) setError('')
                    }}
                    placeholder="Re-enter password"
                    autoComplete="new-password"
                  />
                </div>
                {capsLock && (
                  <span className="text-xs text-semantic-warning-text">Caps Lock is on</span>
                )}
              </div>

              {error && (
                <div id="auth-error" className="field-error" role="alert">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                variant="primary"
                className="w-full"
                style={{ padding: '12px 18px', gap: '8px' }}
                disabled={submitting || !canSubmitRegister}
              >
                {submitting ? 'Creating account…' : 'Create Account'}
                {!submitting && <UserPlus size={16} />}
              </Button>
            </form>
          )}
        </section>
      </div>
    </div>
  )
}
