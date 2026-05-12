import { useState } from 'react'
import { Link } from 'react-router-dom'
import { approvePhase } from '../lib/supabase.js'
import { releaseFunds } from '../lib/stripe.js'

const STATUS = {
  pending:   { label: 'Awaiting Deposit',       color: '#7a8aab', bg: 'rgba(122,138,171,0.12)' },
  funded:    { label: 'Funded — Awaiting Work',  color: '#5b9fd4', bg: 'rgba(91,159,212,0.12)'  },
  submitted: { label: 'Proof Submitted',         color: '#c9a84c', bg: 'rgba(201,168,76,0.12)'  },
  approved:  { label: 'Approved',                color: '#3aa876', bg: 'rgba(58,168,118,0.12)'  },
  released:  { label: 'Funds Released',          color: '#3aa876', bg: 'rgba(58,168,118,0.15)'  },
  disputed:  { label: 'Disputed',                color: '#e05252', bg: 'rgba(224,82,82,0.12)'   },
}

export default function PhaseList({ phases, projectId, viewerRole, onPhaseUpdated, onViewProof }) {
  const [busy, setBusy] = useState(null)

  async function handleApprove(phase) {
    const submission = phase.submissions?.[0]
    if (!submission) return
    setBusy(phase.id)
    try {
      await approvePhase(phase.id, submission.id)
      await releaseFunds(phase.id)
      onPhaseUpdated?.()
    } catch (err) {
      alert('Error releasing funds: ' + err.message)
    } finally {
      setBusy(null)
    }
  }

  if (!phases?.length) {
    return <p style={{ color: 'var(--color-muted)', fontSize: 14 }}>No phases added yet.</p>
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {phases.map((phase, i) => {
        const submission = phase.submissions?.[0]
        const canApprove = viewerRole === 'investor' && phase.status === 'submitted' && submission
        const s = STATUS[phase.status] ?? STATUS.pending

        return (
          <div key={phase.id} style={{
            background: 'var(--color-card)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius)',
            padding: '16px 20px',
            boxShadow: 'var(--shadow-sm)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ width: 24, height: 24, borderRadius: '50%', background: 'var(--color-surface)', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: 'var(--color-muted)', flexShrink: 0 }}>
                  {i + 1}
                </span>
                <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--color-text)' }}>{phase.title}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--color-text)' }}>
                  ${(phase.amount / 100).toLocaleString()}
                </span>
                <span style={{
                  fontSize: 11, fontWeight: 700, color: s.color, background: s.bg,
                  padding: '3px 10px', borderRadius: 20, textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap',
                }}>
                  {s.label}
                </span>
              </div>
            </div>

            {submission && (
              <div style={{ marginTop: 12, padding: '10px 14px', background: 'var(--color-surface)', borderRadius: 4, fontSize: 13, borderLeft: '3px solid var(--color-accent)' }}>
                <p style={{ color: 'var(--color-muted)', marginBottom: 3, fontWeight: 600, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Contractor note</p>
                <p style={{ color: 'var(--color-text)' }}>{submission.notes || '—'}</p>
                {submission.media?.length > 0 && (
                  <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ color: 'var(--color-accent)', fontWeight: 600, fontSize: 12 }}>{submission.media.length} file(s) attached</span>
                    {viewerRole === 'investor' && (
                      <button
                        onClick={() => onViewProof?.(submission)}
                        style={{ background: 'none', border: '1px solid var(--color-accent)', color: 'var(--color-accent)', borderRadius: 'var(--radius)', padding: '3px 10px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                      >
                        View Proof
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {(canApprove || (viewerRole === 'contractor' && phase.status === 'funded')) && (
              <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
                {viewerRole === 'contractor' && phase.status === 'funded' && (
                  <Link to={`/projects/${projectId}/phases/${phase.id}/submit`} style={btnGreen}>
                    Submit Proof
                  </Link>
                )}
                {canApprove && (
                  <button
                    onClick={() => handleApprove(phase)}
                    disabled={busy === phase.id}
                    style={{ ...btnGreen, border: 'none', cursor: 'pointer', opacity: busy === phase.id ? 0.6 : 1 }}
                  >
                    {busy === phase.id ? 'Processing...' : 'Approve & Release Funds'}
                  </button>
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

const btnGreen = {
  display: 'inline-block',
  fontSize: 13,
  fontWeight: 700,
  padding: '7px 16px',
  background: 'var(--color-accent)',
  color: '#0d1117',
  borderRadius: 'var(--radius)',
  textDecoration: 'none',
  letterSpacing: '0.01em',
}
