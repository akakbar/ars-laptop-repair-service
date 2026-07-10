/**
 * LoginPage — animated background circles, shake on failure (PRD AUTH-04).
 */

import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Lock } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../contexts/AuthContext'

export default function LoginPage() {
  const { isAuthenticated, login } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [shake, setShake] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // If already authenticated, bounce to dashboard.
  useEffect(() => {
    if (isAuthenticated) navigate('/', { replace: true })
  }, [isAuthenticated, navigate])

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    const ok = await login(password)
    setSubmitting(false)
    if (ok) {
      toast.success('Welcome back!')
      navigate('/', { replace: true })
    } else {
      setShake(true)
      toast.error('Incorrect password.')
      setTimeout(() => setShake(false), 450)
    }
  }

  return (
    <div className="login-shell">
      <div className="login-bg-circle login-bg-circle--1" aria-hidden />
      <div className="login-bg-circle login-bg-circle--2" aria-hidden />
      <div className="login-bg-circle login-bg-circle--3" aria-hidden />

      <form
        className={`login-card ${shake ? 'shake' : ''}`}
        onSubmit={onSubmit}
      >
        <div className="login-card__brand">
          <div className="login-card__mark" aria-hidden>
            ARS
          </div>
          <h1>ARS Computer Repair Service</h1>
          <p>Sign in to manage your repair workshop</p>
        </div>

        <div className="field mb-4">
          <label htmlFor="password">
            <Lock size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            Password
          </label>
          <input
            id="password"
            type="password"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            autoFocus
            autoComplete="current-password"
          />
        </div>

        <button
          type="submit"
          className="btn btn--primary btn--block"
          disabled={submitting || !password}
        >
          {submitting ? 'Signing in…' : 'Sign In'}
        </button>

        <p className="text-xs text-muted text-center mt-4">
          Default password is <code className="font-mono">password</code> —
          change it in Settings.
        </p>
      </form>
    </div>
  )
}
