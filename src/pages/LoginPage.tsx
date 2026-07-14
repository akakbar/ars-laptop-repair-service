/**
 * LoginPage — animated background circles, shake on failure (PRD AUTH-04).
 */

import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Lock } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../contexts/AuthContext'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'

export default function LoginPage() {
  const { isAuthenticated, login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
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
    const ok = await login(email, password)
    setSubmitting(false)
    if (ok) {
      toast.success('Welcome back!')
      navigate('/', { replace: true })
    } else {
      setShake(true)
      toast.error('Incorrect email or password.')
      setTimeout(() => setShake(false), 450)
    }
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-brand-teal-deep p-md relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-offset left-offset w-500 h-500 rounded-full bg-brand-green opacity-10 blur-3xl pointer-events-none" aria-hidden />
      <div className="absolute bottom-offset right-offset w-600 h-600 rounded-full bg-accent-blue opacity-10 blur-3xl pointer-events-none" aria-hidden />

      <form
        className={`card card-base flex-col p-xl w-full max-w-420 relative z-10 ${shake ? 'animate-shake' : ''}`}
        onSubmit={onSubmit}
        style={{ animation: shake ? 'shake 0.4s cubic-bezier(.36,.07,.19,.97) both' : 'none' }}
      >
        <div className="flex-col items-center text-center mb-xl">
          <div className="flex items-center justify-center font-bold text-heading-3 mb-md" style={{
            width: 56, height: 56, borderRadius: 'var(--rounded-md)',
            backgroundColor: 'var(--color-brand-green)', color: 'var(--color-brand-teal-deep)'
          }} aria-hidden>
            ARS
          </div>
          <h1 className="heading-3 mb-2">ARS Laptop Repair Service</h1>
          <p className="text-body-md text-muted">Sign in to manage your repair workshop</p>
        </div>

        <div className="flex-col gap-sm mb-lg">
          <div className="flex-col gap-xs">
            <label htmlFor="email" className="flex items-center text-body-sm text-ink font-medium">
              Email
            </label>
            <Input
              id="email"
              type="email"
              fullWidth
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              autoFocus
              autoComplete="email"
            />
          </div>
          <div className="flex-col gap-xs">
            <label htmlFor="password" className="flex items-center text-body-sm text-ink font-medium">
              <Lock size={14} className="mr-2" />
              Password
            </label>
            <Input
              id="password"
              type="password"
              fullWidth
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
            />
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          style={{ width: '100%', justifyContent: 'center', padding: '12px' }}
          disabled={submitting || !email || !password}
        >
          {submitting ? 'Signing in…' : 'Sign In'}
        </Button>

        <p className="text-xs text-muted text-center mt-6">
          Sign in using your Supabase account credentials.
        </p>
      </form>

    </div>
  )
}
