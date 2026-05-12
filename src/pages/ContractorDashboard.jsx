import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getProjects, signOut } from '../lib/supabase.js'
import { createConnectOnboardingLink } from '../lib/stripe.js'
import ProjectCard from '../components/ProjectCard.jsx'

export default function ContractorDashboard({ session }) {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [onboarding, setOnboarding] = useState(false)

  const hasStripeAccount = !!session.user.user_metadata?.stripe_account_id

  useEffect(() => {
    getProjects('contractor', session.user.id).then(({ data }) => {
      setProjects(data ?? [])
      setLoading(false)
    })
  }, [])

  async function handleStripeOnboard() {
    setOnboarding(true)
    try {
      const { url } = await createConnectOnboardingLink(window.location.origin)
      window.location.href = url
    } catch (err) {
      alert('Could not start onboarding: ' + err.message)
      setOnboarding(false)
    }
  }

  const fundedPhases = projects.flatMap(p =>
    (p.phases ?? []).filter(ph => ph.status === 'funded').map(ph => ({ ...ph, projectTitle: p.title, projectId: p.id }))
  )

  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-surface)' }}>
      {/* Top nav */}
      <nav style={{ background: 'var(--color-card)', borderBottom: '1px solid var(--color-border)', padding: '0 32px', height: 60, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none"><circle cx="14" cy="14" r="12.5" stroke="rgba(201,168,76,0.45)" strokeWidth="1.5"/><circle cx="14" cy="14" r="8" stroke="rgba(201,168,76,0.2)" strokeWidth="1"/><circle cx="26" cy="14" r="1.5" fill="rgba(201,168,76,0.25)" stroke="rgba(201,168,76,0.5)" strokeWidth="1"/><circle cx="2" cy="14" r="1.5" fill="rgba(201,168,76,0.25)" stroke="rgba(201,168,76,0.5)" strokeWidth="1"/><circle cx="14" cy="2" r="1.5" fill="rgba(201,168,76,0.25)" stroke="rgba(201,168,76,0.5)" strokeWidth="1"/><circle cx="14" cy="26" r="1.5" fill="rgba(201,168,76,0.25)" stroke="rgba(201,168,76,0.5)" strokeWidth="1"/><circle cx="14" cy="14" r="4.5" fill="rgba(201,168,76,0.08)" stroke="#c9a84c" strokeWidth="1.5"/><line x1="14" y1="14" x2="10" y2="7" stroke="#c9a84c" strokeWidth="1.5" strokeLinecap="round"/><circle cx="14" cy="14" r="1.5" fill="#c9a84c"/></svg>
          <span style={{ fontWeight: 800, fontSize: 16, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--color-text)' }}>ROBB</span>
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ fontSize: 12, color: 'var(--color-muted)', background: 'var(--color-surface)', padding: '3px 10px', borderRadius: 20, border: '1px solid var(--color-border)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Contractor</span>
          <span style={{ fontSize: 13, color: 'var(--color-muted)' }}>{session.user.email}</span>
          <Link to="/account" style={{ fontSize: 13, color: 'var(--color-accent)', fontWeight: 600, textDecoration: 'none' }}>Account</Link>
          <button onClick={signOut} style={btnGhost}>Sign out</button>
        </div>
      </nav>

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '36px 24px' }}>
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.3px' }}>My Work</h1>
          <p style={{ color: 'var(--color-muted)', fontSize: 13, marginTop: 3 }}>Projects assigned to you and phases ready to submit.</p>
        </div>

        {/* Stripe onboarding banner */}
        {!hasStripeAccount && (
          <div style={{ background: 'rgba(201,168,76,0.07)', border: '1.5px solid rgba(201,168,76,0.3)', borderRadius: 'var(--radius)', padding: '18px 22px', marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20, flexWrap: 'wrap', boxShadow: 'var(--shadow-sm)' }}>
            <div>
              <p style={{ fontWeight: 700, fontSize: 14, marginBottom: 3 }}>Set up your payout account</p>
              <p style={{ fontSize: 13, color: 'var(--color-muted)' }}>Connect your bank account via Stripe to receive payments when phases are approved.</p>
            </div>
            <button onClick={handleStripeOnboard} disabled={onboarding} style={{ ...btnGreen, whiteSpace: 'nowrap' }}>
              {onboarding ? 'Redirecting...' : 'Connect Bank Account'}
            </button>
          </div>
        )}

        {/* Phases ready to submit */}
        {fundedPhases.length > 0 && (
          <section style={{ marginBottom: 32 }}>
            <h2 style={{ fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-accent)', marginBottom: 12 }}>
              Ready to Submit — {fundedPhases.length} phase(s)
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {fundedPhases.map(phase => (
                <div key={phase.id} style={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius)', padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, boxShadow: 'var(--shadow-sm)' }}>
                  <div>
                    <p style={{ fontWeight: 700, fontSize: 14 }}>{phase.title}</p>
                    <p style={{ color: 'var(--color-muted)', fontSize: 12, marginTop: 2 }}>{phase.projectTitle}</p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <span style={{ fontWeight: 800, fontSize: 15 }}>${(phase.amount / 100).toLocaleString()}</span>
                    <a href={`/projects/${phase.projectId}/phases/${phase.id}/submit`} style={btnGreen}>
                      Submit Proof
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* All projects */}
        <section>
          <h2 style={{ fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-muted)', marginBottom: 12 }}>
            All Projects
          </h2>
          {loading ? (
            <p style={{ color: 'var(--color-muted)', fontSize: 14 }}>Loading...</p>
          ) : projects.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '64px 24px', background: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius)' }}>
              <p style={{ fontWeight: 700, fontSize: 15, marginBottom: 6 }}>No projects assigned</p>
              <p style={{ color: 'var(--color-muted)', fontSize: 13 }}>Ask your investor to add you by email when creating a project.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {projects.map(p => <ProjectCard key={p.id} project={p} />)}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

const btnGreen = { display: 'inline-block', padding: '8px 16px', background: 'var(--color-accent)', color: '#0d1117', border: 'none', borderRadius: 'var(--radius)', fontWeight: 700, fontSize: 13, cursor: 'pointer', textDecoration: 'none' }
const btnGhost = { padding: '8px 14px', background: 'transparent', color: 'var(--color-muted)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius)', fontSize: 13, cursor: 'pointer', fontWeight: 600 }
