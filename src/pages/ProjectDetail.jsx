import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js'
import { getProject, approvePhase } from '../lib/supabase.js'
import { depositToEscrow, getStripe, releaseFunds } from '../lib/stripe.js'
import PhaseList from '../components/PhaseList.jsx'
import SubmissionViewer from '../components/SubmissionViewer.jsx'

export default function ProjectDetail({ session }) {
  const { projectId } = useParams()
  const [project, setProject] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeDeposit, setActiveDeposit] = useState(null) // { phase, clientSecret }
  const [selectedSubmission, setSelectedSubmission] = useState(null)

  const role = session.user.user_metadata?.role ?? 'investor'

  async function load() {
    const { data } = await getProject(projectId)
    setProject(data)
    setLoading(false)
  }

  useEffect(() => { load() }, [projectId])

  async function handleDeposit(phase) {
    setActiveDeposit({ phase, clientSecret: null })
    try {
      const { clientSecret } = await depositToEscrow(phase.id, phase.amount)
      setActiveDeposit({ phase, clientSecret })
    } catch (err) {
      alert('Error: ' + err.message)
      setActiveDeposit(null)
    }
  }

  if (loading) return <Loading />
  if (!project) return <div style={{ padding: 32, color: 'var(--color-danger)' }}>Project not found.</div>

  const pendingPhases = (project.phases ?? []).filter(p => p.status === 'pending')
  const submittedPhases = (project.phases ?? []).filter(p => p.status === 'submitted')
  const totalAmount = (project.phases ?? []).reduce((sum, p) => sum + p.amount, 0)
  const releasedAmount = (project.phases ?? []).filter(p => p.status === 'released').reduce((sum, p) => sum + p.amount, 0)

  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-surface)' }}>
      {/* Top nav */}
      <nav style={{ background: 'var(--color-card)', borderBottom: '1px solid var(--color-border)', padding: '0 32px', height: 60, display: 'flex', alignItems: 'center', gap: 16 }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none"><circle cx="14" cy="14" r="12.5" stroke="rgba(201,168,76,0.45)" strokeWidth="1.5"/><circle cx="14" cy="14" r="8" stroke="rgba(201,168,76,0.2)" strokeWidth="1"/><circle cx="26" cy="14" r="1.5" fill="rgba(201,168,76,0.25)" stroke="rgba(201,168,76,0.5)" strokeWidth="1"/><circle cx="2" cy="14" r="1.5" fill="rgba(201,168,76,0.25)" stroke="rgba(201,168,76,0.5)" strokeWidth="1"/><circle cx="14" cy="2" r="1.5" fill="rgba(201,168,76,0.25)" stroke="rgba(201,168,76,0.5)" strokeWidth="1"/><circle cx="14" cy="26" r="1.5" fill="rgba(201,168,76,0.25)" stroke="rgba(201,168,76,0.5)" strokeWidth="1"/><circle cx="14" cy="14" r="4.5" fill="rgba(201,168,76,0.08)" stroke="#c9a84c" strokeWidth="1.5"/><line x1="14" y1="14" x2="10" y2="7" stroke="#c9a84c" strokeWidth="1.5" strokeLinecap="round"/><circle cx="14" cy="14" r="1.5" fill="#c9a84c"/></svg>
          <span style={{ fontWeight: 800, fontSize: 16, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--color-text)' }}>ROBB</span>
        </Link>
        <span style={{ color: 'var(--color-border)', fontSize: 18 }}>/</span>
        <span style={{ fontSize: 14, color: 'var(--color-muted)' }}>Projects</span>
        <span style={{ color: 'var(--color-border)', fontSize: 18 }}>/</span>
        <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text)' }}>{project.title}</span>
      </nav>

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '36px 24px' }}>
        {/* Project header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.3px', marginBottom: 4 }}>{project.title}</h1>
            <p style={{ color: 'var(--color-muted)', fontSize: 13 }}>
              Created {new Date(project.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </p>
          </div>

          {/* Stats */}
          <div style={{ display: 'flex', gap: 1, background: 'var(--color-border)', borderRadius: 'var(--radius)', overflow: 'hidden', border: '1px solid var(--color-border)' }}>
            {[
              { label: 'Total', value: `$${(totalAmount / 100).toLocaleString()}` },
              { label: 'Released', value: `$${(releasedAmount / 100).toLocaleString()}` },
              { label: 'Phases', value: `${(project.phases ?? []).length}` },
            ].map(stat => (
              <div key={stat.label} style={{ background: 'var(--color-card)', padding: '10px 20px', textAlign: 'center' }}>
                <p style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-muted)', marginBottom: 2 }}>{stat.label}</p>
                <p style={{ fontSize: 16, fontWeight: 800, color: 'var(--color-text)' }}>{stat.value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Alert: pending deposits */}
        {role === 'investor' && pendingPhases.length > 0 && (
          <div style={{ background: 'rgba(201,168,76,0.07)', border: '1.5px solid rgba(201,168,76,0.3)', borderRadius: 'var(--radius)', padding: '16px 20px', marginBottom: 20 }}>
            <p style={{ fontWeight: 700, fontSize: 14, marginBottom: 10, color: '#c9a84c' }}>Fund these phases to allow work to begin</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {pendingPhases.map(phase => (
                <div key={phase.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 14, color: 'var(--color-text)' }}>{phase.title} — <strong>${(phase.amount / 100).toLocaleString()}</strong></span>
                  <button
                    onClick={() => handleDeposit(phase)}
                    disabled={activeDeposit?.phase?.id === phase.id}
                    style={{ padding: '6px 14px', background: 'var(--color-accent)', color: '#0d1117', border: 'none', borderRadius: 'var(--radius)', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
                  >
                    {activeDeposit?.phase?.id === phase.id && !activeDeposit.clientSecret ? 'Loading...' : 'Fund Phase'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Alert: review needed */}
        {role === 'investor' && submittedPhases.length > 0 && (
          <div style={{ background: 'rgba(91,159,212,0.08)', border: '1.5px solid rgba(91,159,212,0.3)', borderRadius: 'var(--radius)', padding: '14px 20px', marginBottom: 20 }}>
            <p style={{ fontWeight: 700, fontSize: 14, color: '#5b9fd4' }}>
              {submittedPhases.length} phase(s) waiting for your approval — review proof below and release funds.
            </p>
          </div>
        )}

        {/* Phases */}
        <section style={{ marginBottom: 36 }}>
          <h2 style={{ fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-muted)', marginBottom: 14 }}>Phases</h2>
          <PhaseList
            phases={project.phases}
            projectId={projectId}
            viewerRole={role}
            onPhaseUpdated={load}
            onViewProof={setSelectedSubmission}
          />
        </section>

        {selectedSubmission && (
          <section>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-muted)' }}>Proof Review</h2>
              <button onClick={() => setSelectedSubmission(null)} style={{ background: 'none', border: 'none', color: 'var(--color-muted)', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>Close</button>
            </div>
            <SubmissionViewer submission={selectedSubmission} />
            {role === 'investor' && selectedSubmission.status === 'pending' && (
              <div style={{ marginTop: 16, display: 'flex', gap: 10 }}>
                <ApproveButton
                  phase={(project.phases ?? []).find(p => p.submissions?.[0]?.id === selectedSubmission.id)}
                  submission={selectedSubmission}
                  onSuccess={() => { setSelectedSubmission(null); load() }}
                />
              </div>
            )}
          </section>
        )}
      </div>

      {/* Payment modal */}
      {activeDeposit?.clientSecret && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: 24 }}>
          <div style={{ background: 'var(--color-card)', borderRadius: 'var(--radius)', padding: 32, width: '100%', maxWidth: 480, boxShadow: '0 20px 60px rgba(0,0,0,0.6)', border: '1px solid var(--color-border)' }}>
            <h2 style={{ fontSize: 16, fontWeight: 800, marginBottom: 4 }}>Fund Phase: {activeDeposit.phase.title}</h2>
            <p style={{ fontSize: 13, color: 'var(--color-muted)', marginBottom: 24 }}>
              ${(activeDeposit.phase.amount / 100).toLocaleString()} will be held in escrow until you approve the completed work.
            </p>
            <Elements stripe={getStripe()}>
              <CheckoutForm
                phase={activeDeposit.phase}
                clientSecret={activeDeposit.clientSecret}
                onCancel={() => setActiveDeposit(null)}
                onSuccess={() => { setActiveDeposit(null); load() }}
              />
            </Elements>
          </div>
        </div>
      )}
    </div>
  )
}

function CheckoutForm({ phase, clientSecret, onCancel, onSuccess }) {
  const stripe = useStripe()
  const elements = useElements()
  const [paying, setPaying] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!stripe || !elements) return
    setPaying(true)
    setError(null)
    const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
      payment_method: { card: elements.getElement(CardElement) },
    })
    if (error) {
      setError(error.message)
      setPaying(false)
    } else if (paymentIntent?.status === 'succeeded') {
      onSuccess()
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div style={{ border: '1.5px solid var(--color-border)', borderRadius: 'var(--radius)', padding: '12px 14px', background: 'var(--color-surface)' }}>
        <CardElement options={{ style: { base: { fontSize: '15px', color: '#e1e7f5', '::placeholder': { color: '#7a8aab' }, backgroundColor: 'transparent' } } }} />
      </div>
      {error && <p style={{ color: 'var(--color-danger)', fontSize: 13, marginTop: 10 }}>{error}</p>}
      <div style={{ display: 'flex', gap: 8, marginTop: 20 }}>
        <button
          type="submit"
          disabled={!stripe || paying}
          style={{ flex: 1, padding: '10px 0', background: 'var(--color-accent)', color: '#0d1117', border: 'none', borderRadius: 'var(--radius)', fontSize: 14, fontWeight: 700, cursor: paying ? 'not-allowed' : 'pointer', opacity: paying ? 0.7 : 1 }}
        >
          {paying ? 'Processing...' : `Pay $${(phase.amount / 100).toLocaleString()}`}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={paying}
          style={{ padding: '10px 16px', background: 'transparent', border: '1.5px solid var(--color-border)', borderRadius: 'var(--radius)', fontSize: 14, fontWeight: 600, cursor: 'pointer', color: 'var(--color-muted)' }}
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

function ApproveButton({ phase, submission, onSuccess }) {
  const [busy, setBusy] = useState(false)
  if (!phase || !submission) return null

  async function handle() {
    setBusy(true)
    try {
      await approvePhase(phase.id, submission.id)
      await releaseFunds(phase.id)
      onSuccess()
    } catch (err) {
      alert('Error releasing funds: ' + err.message)
      setBusy(false)
    }
  }

  return (
    <button
      onClick={handle}
      disabled={busy}
      style={{ padding: '11px 24px', background: 'var(--color-accent)', color: '#0d1117', border: 'none', borderRadius: 'var(--radius)', fontWeight: 700, fontSize: 14, cursor: busy ? 'not-allowed' : 'pointer', opacity: busy ? 0.7 : 1 }}
    >
      {busy ? 'Processing...' : 'Approve & Release Funds'}
    </button>
  )
}

function Loading() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <p style={{ color: 'var(--color-muted)', fontSize: 14 }}>Loading...</p>
    </div>
  )
}
