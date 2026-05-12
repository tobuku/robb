import { useState } from 'react'
import { signIn, signUp, resetPassword } from '../lib/supabase.js'

export default function AuthPage() {
  const [mode, setMode] = useState('login')
  const [role, setRole] = useState('investor')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    if (mode === 'forgot') {
      const { error } = await resetPassword(email)
      setLoading(false)
      if (error) setError(error.message)
      else setDone(true)
      return
    }
    const { error } = mode === 'login'
      ? await signIn(email, password)
      : await signUp(email, password, role)
    setLoading(false)
    if (error) setError(error.message)
    else if (mode === 'register') setDone(true)
  }

  if (done) {
    return (
      <div style={wrapStyle}>
        <div style={panelLeft}>
          <BrandPanel />
        </div>
        <div style={panelRight}>
          <div style={formWrap}>
            <div style={{ marginBottom: 8, width: 40, height: 40, background: 'var(--color-accent-light)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M4 10l4 4 8-8" stroke="#c9a84c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>Check your email</h2>
            <p style={{ color: 'var(--color-muted)', lineHeight: 1.6 }}>
              We sent a {mode === 'forgot' ? 'password reset link' : 'confirmation link'} to <strong style={{ color: 'var(--color-text)' }}>{email}</strong>.<br />
              {mode === 'forgot' ? 'Click it to reset your password.' : 'Click it to activate your account.'}
            </p>
            {mode === 'forgot' && (
              <button
                type="button"
                onClick={() => { setMode('login'); setDone(false) }}
                style={{ marginTop: 16, background: 'none', border: 'none', color: 'var(--color-accent)', fontWeight: 600, fontSize: 14, cursor: 'pointer', padding: 0 }}
              >
                Back to sign in
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={wrapStyle}>
      <div style={panelLeft}>
        <BrandPanel />
      </div>

      <div style={panelRight}>
        <div style={formWrap}>
          <div style={{ marginBottom: 32 }}>
            <h1 style={{ fontSize: 24, fontWeight: 700, letterSpacing: '-0.4px', marginBottom: 6 }}>
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h1>
            <p style={{ color: 'var(--color-muted)', fontSize: 14 }}>
              {mode === 'login'
                ? "Don't have an account? "
                : 'Already have an account? '}
              <button
                type="button"
                onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(null) }}
                style={{ background: 'none', border: 'none', color: 'var(--color-accent)', fontWeight: 600, fontSize: 14, cursor: 'pointer', padding: 0 }}
              >
                {mode === 'login' ? 'Sign up' : 'Sign in'}
              </button>
            </p>
          </div>

          {mode === 'forgot' && (
            <p style={{ color: 'var(--color-muted)', fontSize: 14, marginBottom: 8 }}>
              Enter your email and we'll send you a reset link.{' '}
              <button
                type="button"
                onClick={() => { setMode('login'); setError(null) }}
                style={{ background: 'none', border: 'none', color: 'var(--color-accent)', fontWeight: 600, fontSize: 14, cursor: 'pointer', padding: 0 }}
              >
                Back to sign in
              </button>
            </p>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {mode === 'register' && (
              <div>
                <label style={labelStyle}>I am a</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {['investor', 'contractor'].map(r => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRole(r)}
                      style={{
                        padding: '11px',
                        border: `1.5px solid ${role === r ? 'var(--color-accent)' : 'var(--color-border)'}`,
                        borderRadius: 'var(--radius)',
                        background: role === r ? 'var(--color-accent-light)' : 'var(--color-bg)',
                        color: role === r ? 'var(--color-accent)' : 'var(--color-muted)',
                        fontWeight: 600,
                        fontSize: 14,
                        textTransform: 'capitalize',
                        transition: 'all 0.15s',
                      }}
                    >
                      {r === 'investor' ? 'Investor / Owner' : 'Contractor'}
                    </button>
                  ))}
                </div>
                <p style={{ fontSize: 12, color: 'var(--color-muted)', marginTop: 6 }}>
                  {role === 'investor'
                    ? 'You deposit funds and approve completed work.'
                    : 'You complete phases and receive payouts.'}
                </p>
              </div>
            )}

            <div>
              <label style={labelStyle}>Email address</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
                style={inputStyle}
              />
            </div>

            {mode !== 'forgot' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <label style={labelStyle}>Password</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => { setMode('forgot'); setError(null) }}
                      style={{ background: 'none', border: 'none', color: 'var(--color-accent)', fontWeight: 600, fontSize: 12, cursor: 'pointer', padding: 0 }}
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  minLength={8}
                  placeholder="Min. 8 characters"
                  style={inputStyle}
                />
              </div>
            )}

            {error && (
              <div style={{ background: 'rgba(224,82,82,0.1)', border: '1px solid rgba(224,82,82,0.3)', borderRadius: 'var(--radius)', padding: '10px 14px', fontSize: 13, color: 'var(--color-danger)' }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                marginTop: 4,
                padding: '13px',
                background: loading ? 'var(--color-accent-dark)' : 'var(--color-accent)',
                color: '#0d1117',
                border: 'none',
                borderRadius: 'var(--radius)',
                fontWeight: 700,
                fontSize: 15,
                letterSpacing: '0.01em',
                transition: 'background 0.15s',
              }}
            >
              {loading ? 'Loading...' : mode === 'login' ? 'Sign In' : mode === 'forgot' ? 'Send Reset Link' : 'Create Account'}
            </button>
          </form>

          <p style={{ marginTop: 24, fontSize: 12, color: 'var(--color-muted)', textAlign: 'center', lineHeight: 1.6 }}>
            By continuing, you agree to Robb's Terms of Service and Privacy Policy.
          </p>
        </div>
      </div>
    </div>
  )
}

function BrandPanel() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: '48px 40px' }}>
      <div style={{ marginBottom: 'auto' }}>
        {/* Wordmark */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 44 }}>
          <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
            <circle cx="17" cy="17" r="15.5" stroke="rgba(201,168,76,0.45)" strokeWidth="1.5"/>
            <circle cx="17" cy="17" r="10" stroke="rgba(201,168,76,0.2)" strokeWidth="1"/>
            <circle cx="32" cy="17" r="2" fill="rgba(201,168,76,0.25)" stroke="rgba(201,168,76,0.5)" strokeWidth="1"/>
            <circle cx="2" cy="17" r="2" fill="rgba(201,168,76,0.25)" stroke="rgba(201,168,76,0.5)" strokeWidth="1"/>
            <circle cx="17" cy="2" r="2" fill="rgba(201,168,76,0.25)" stroke="rgba(201,168,76,0.5)" strokeWidth="1"/>
            <circle cx="17" cy="32" r="2" fill="rgba(201,168,76,0.25)" stroke="rgba(201,168,76,0.5)" strokeWidth="1"/>
            <circle cx="17" cy="17" r="5.5" fill="rgba(201,168,76,0.08)" stroke="#c9a84c" strokeWidth="1.5"/>
            <line x1="17" y1="17" x2="12.5" y2="9" stroke="#c9a84c" strokeWidth="1.5" strokeLinecap="round"/>
            <circle cx="17" cy="17" r="2" fill="#c9a84c"/>
          </svg>
          <div>
            <div style={{ fontSize: 21, fontWeight: 900, color: '#c9a84c', letterSpacing: '0.2em', textTransform: 'uppercase', lineHeight: 1 }}>ROBB</div>
            <div style={{ fontSize: 9, fontWeight: 700, color: 'rgba(201,168,76,0.45)', letterSpacing: '0.32em', textTransform: 'uppercase', marginTop: 3 }}>ESCROW PLATFORM</div>
          </div>
        </div>

        {/* Vault dial illustration */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 36 }}>
          <svg width="148" height="148" viewBox="0 0 140 140" fill="none">
            <circle cx="70" cy="70" r="66" stroke="rgba(201,168,76,0.1)" strokeWidth="1"/>
            <circle cx="70" cy="70" r="58" stroke="rgba(201,168,76,0.35)" strokeWidth="2"/>
            <line x1="70" y1="12" x2="70" y2="22" stroke="rgba(201,168,76,0.5)" strokeWidth="2" strokeLinecap="round"/>
            <line x1="70" y1="118" x2="70" y2="128" stroke="rgba(201,168,76,0.5)" strokeWidth="2" strokeLinecap="round"/>
            <line x1="12" y1="70" x2="22" y2="70" stroke="rgba(201,168,76,0.5)" strokeWidth="2" strokeLinecap="round"/>
            <line x1="118" y1="70" x2="128" y2="70" stroke="rgba(201,168,76,0.5)" strokeWidth="2" strokeLinecap="round"/>
            <line x1="28.5" y1="28.5" x2="35.5" y2="35.5" stroke="rgba(201,168,76,0.25)" strokeWidth="1.5" strokeLinecap="round"/>
            <line x1="111.5" y1="28.5" x2="104.5" y2="35.5" stroke="rgba(201,168,76,0.25)" strokeWidth="1.5" strokeLinecap="round"/>
            <line x1="28.5" y1="111.5" x2="35.5" y2="104.5" stroke="rgba(201,168,76,0.25)" strokeWidth="1.5" strokeLinecap="round"/>
            <line x1="111.5" y1="111.5" x2="104.5" y2="104.5" stroke="rgba(201,168,76,0.25)" strokeWidth="1.5" strokeLinecap="round"/>
            <circle cx="122" cy="70" r="4" fill="rgba(8,12,19,0.9)" stroke="rgba(201,168,76,0.4)" strokeWidth="1.5"/>
            <circle cx="96" cy="115" r="4" fill="rgba(8,12,19,0.9)" stroke="rgba(201,168,76,0.4)" strokeWidth="1.5"/>
            <circle cx="44" cy="115" r="4" fill="rgba(8,12,19,0.9)" stroke="rgba(201,168,76,0.4)" strokeWidth="1.5"/>
            <circle cx="18" cy="70" r="4" fill="rgba(8,12,19,0.9)" stroke="rgba(201,168,76,0.4)" strokeWidth="1.5"/>
            <circle cx="44" cy="25" r="4" fill="rgba(8,12,19,0.9)" stroke="rgba(201,168,76,0.4)" strokeWidth="1.5"/>
            <circle cx="96" cy="25" r="4" fill="rgba(8,12,19,0.9)" stroke="rgba(201,168,76,0.4)" strokeWidth="1.5"/>
            <circle cx="70" cy="70" r="32" stroke="rgba(201,168,76,0.2)" strokeWidth="1"/>
            <circle cx="70" cy="70" r="20" fill="rgba(201,168,76,0.05)" stroke="#c9a84c" strokeWidth="1.5"/>
            <line x1="70" y1="70" x2="56" y2="37" stroke="#c9a84c" strokeWidth="2" strokeLinecap="round"/>
            <circle cx="70" cy="70" r="3.5" fill="#c9a84c"/>
          </svg>
        </div>

        <h2 style={{ fontSize: 27, fontWeight: 800, color: '#fff', lineHeight: 1.25, letterSpacing: '-0.4px', marginBottom: 14 }}>
          Escrow built for<br />construction.
        </h2>
        <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14, lineHeight: 1.7, maxWidth: 320 }}>
          Investors lock funds before work starts. Contractors submit geotagged proof. Funds release on approval.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {[
          { label: 'Funds held in escrow', sub: 'until you approve' },
          { label: 'Geotagged proof', sub: 'photos and video from the job site' },
          { label: 'Instant payouts', sub: 'to contractor on approval' },
        ].map(item => (
          <div key={item.label} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
            <div style={{ width: 6, height: 6, borderRadius: 1, background: '#c9a84c', transform: 'rotate(45deg)', flexShrink: 0, marginTop: 5 }} />
            <div>
              <p style={{ color: 'rgba(255,255,255,0.85)', fontWeight: 600, fontSize: 13 }}>{item.label}</p>
              <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12 }}>{item.sub}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

const wrapStyle = {
  minHeight: '100vh',
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
}

const panelLeft = {
  background: 'linear-gradient(160deg, #0d1520 0%, #080c13 100%)',
  minHeight: '100vh',
}

const panelRight = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '40px 24px',
  background: 'var(--color-surface)',
  borderLeft: '1px solid rgba(201,168,76,0.1)',
}

const formWrap = {
  width: '100%',
  maxWidth: 380,
}

const labelStyle = {
  display: 'block',
  fontSize: 13,
  fontWeight: 600,
  color: 'var(--color-text)',
  marginBottom: 6,
}

const inputStyle = {
  width: '100%',
  padding: '11px 13px',
  background: 'var(--color-bg)',
  border: '1.5px solid var(--color-border)',
  borderRadius: 'var(--radius)',
  color: 'var(--color-text)',
  fontSize: 14,
  outline: 'none',
  transition: 'border-color 0.15s',
}
