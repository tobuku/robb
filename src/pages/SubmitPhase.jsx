import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { getProject, submitPhase } from '../lib/supabase.js'
import MediaUpload from '../components/MediaUpload.jsx'

export default function SubmitPhase({ session }) {
  const { projectId, phaseId } = useParams()
  const navigate = useNavigate()
  const [project, setProject] = useState(null)
  const [phase, setPhase] = useState(null)
  const [notes, setNotes] = useState('')
  const [submissionId, setSubmissionId] = useState(null)
  const [mediaCount, setMediaCount] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    getProject(projectId).then(({ data }) => {
      setProject(data)
      setPhase((data?.phases ?? []).find(p => p.id === phaseId) ?? null)
    })
  }, [projectId, phaseId])

  async function handleStartSubmission() {
    if (submissionId) return
    setSubmitting(true)
    setError(null)
    const { data, error } = await submitPhase(phaseId, notes)
    if (error) {
      setError(error.message)
      setSubmitting(false)
      return
    }
    setSubmissionId(data.id)
    setSubmitting(false)
  }

  if (!project || !phase) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--color-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: 'var(--color-muted)' }}>Loading...</p>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-surface)' }}>
      {/* Nav */}
      <nav style={{ background: 'var(--color-card)', borderBottom: '1px solid var(--color-border)', padding: '0 32px', height: 60, display: 'flex', alignItems: 'center', gap: 12 }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none"><circle cx="14" cy="14" r="12.5" stroke="rgba(201,168,76,0.45)" strokeWidth="1.5"/><circle cx="14" cy="14" r="8" stroke="rgba(201,168,76,0.2)" strokeWidth="1"/><circle cx="26" cy="14" r="1.5" fill="rgba(201,168,76,0.25)" stroke="rgba(201,168,76,0.5)" strokeWidth="1"/><circle cx="2" cy="14" r="1.5" fill="rgba(201,168,76,0.25)" stroke="rgba(201,168,76,0.5)" strokeWidth="1"/><circle cx="14" cy="2" r="1.5" fill="rgba(201,168,76,0.25)" stroke="rgba(201,168,76,0.5)" strokeWidth="1"/><circle cx="14" cy="26" r="1.5" fill="rgba(201,168,76,0.25)" stroke="rgba(201,168,76,0.5)" strokeWidth="1"/><circle cx="14" cy="14" r="4.5" fill="rgba(201,168,76,0.08)" stroke="#c9a84c" strokeWidth="1.5"/><line x1="14" y1="14" x2="10" y2="7" stroke="#c9a84c" strokeWidth="1.5" strokeLinecap="round"/><circle cx="14" cy="14" r="1.5" fill="#c9a84c"/></svg>
          <span style={{ fontWeight: 800, fontSize: 16, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--color-text)' }}>ROBB</span>
        </Link>
        <span style={{ color: 'var(--color-border)', fontSize: 18 }}>/</span>
        <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', color: 'var(--color-muted)', cursor: 'pointer', fontSize: 13, fontWeight: 600, padding: 0 }}>
          ← Back
        </button>
        <span style={{ color: 'var(--color-border)', fontSize: 18 }}>/</span>
        <span style={{ fontSize: 14, fontWeight: 700 }}>Submit Proof</span>
      </nav>

      <div style={{ maxWidth: 600, margin: '0 auto', padding: '40px 24px' }}>
        {/* Phase info */}
        <div style={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius)', padding: '18px 22px', marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: 'var(--shadow-sm)' }}>
          <div>
            <p style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-muted)', marginBottom: 3 }}>{project.title}</p>
            <p style={{ fontWeight: 800, fontSize: 16 }}>{phase.title}</p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <p style={{ fontSize: 12, color: 'var(--color-muted)', marginBottom: 2 }}>Phase value</p>
            <p style={{ fontWeight: 800, fontSize: 20, color: 'var(--color-accent)' }}>${(phase.amount / 100).toLocaleString()}</p>
          </div>
        </div>

        {!submissionId ? (
          <div style={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius)', padding: 28, boxShadow: 'var(--shadow-sm)' }}>
            <h2 style={{ fontWeight: 800, fontSize: 16, marginBottom: 6 }}>Step 1 — Add your notes</h2>
            <p style={{ color: 'var(--color-muted)', fontSize: 13, marginBottom: 18 }}>
              Describe the work completed. Be specific — this helps the investor approve faster.
            </p>
            <label style={labelStyle}>Notes for investor</label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="e.g. Concrete footings poured, forms removed, area cleaned. All work per approved plans."
              rows={5}
              style={{ ...inputStyle, resize: 'vertical' }}
            />
            {error && <div style={{ marginTop: 12, padding: '10px 14px', background: 'rgba(224,82,82,0.1)', border: '1px solid rgba(224,82,82,0.3)', borderRadius: 4, fontSize: 13, color: 'var(--color-danger)' }}>{error}</div>}
            <button onClick={handleStartSubmission} disabled={submitting} style={{ ...btnGreen, marginTop: 20, border: 'none', cursor: 'pointer', opacity: submitting ? 0.7 : 1 }}>
              {submitting ? 'Creating submission...' : 'Continue — Add Photos & Video'}
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius)', padding: 28, boxShadow: 'var(--shadow-sm)' }}>
              <h2 style={{ fontWeight: 800, fontSize: 16, marginBottom: 6 }}>Step 2 — Upload proof</h2>
              <p style={{ color: 'var(--color-muted)', fontSize: 13, marginBottom: 18 }}>
                Photos and video taken from the job site. GPS coordinates are captured automatically.
              </p>
              <MediaUpload
                submissionId={submissionId}
                onUploaded={files => setMediaCount(c => c + files.length)}
              />
            </div>

            <div style={{ background: 'var(--color-accent-light)', border: '1.5px solid var(--color-accent)', borderRadius: 'var(--radius)', padding: '18px 22px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <p style={{ fontWeight: 700, fontSize: 14 }}>
                  {mediaCount > 0 ? `${mediaCount} file(s) uploaded` : 'Ready to notify investor'}
                </p>
                <p style={{ fontSize: 12, color: 'var(--color-muted)', marginTop: 2 }}>
                  {mediaCount === 0 ? 'You can submit without photos, but visual proof speeds up approval.' : 'Files saved. Tap below to notify the investor.'}
                </p>
              </div>
              <button onClick={() => navigate(`/projects/${projectId}`)} style={{ ...btnGreen, border: 'none', cursor: 'pointer' }}>
                Done — Notify Investor
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

const labelStyle = { display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--color-text)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }
const inputStyle = { width: '100%', padding: '11px 13px', background: 'var(--color-surface)', border: '1.5px solid var(--color-border)', borderRadius: 'var(--radius)', color: 'var(--color-text)', fontSize: 14, outline: 'none' }
const btnGreen = { display: 'inline-block', padding: '11px 22px', background: 'var(--color-accent)', color: '#0d1117', borderRadius: 'var(--radius)', fontWeight: 700, fontSize: 14, textDecoration: 'none' }
