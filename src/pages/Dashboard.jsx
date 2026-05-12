import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { createProject, addPhase, getProjects, signOut } from '../lib/supabase.js'
import ProjectCard from '../components/ProjectCard.jsx'

export default function Dashboard({ session }) {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [showNew, setShowNew] = useState(false)
  const [form, setForm] = useState({ title: '', contractorEmail: '' })
  const [phases, setPhases] = useState([{ title: '', amount: '' }])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  async function load() {
    const { data } = await getProjects('investor', session.user.id)
    setProjects(data ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  async function handleCreate(e) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const { data: project, error: pErr } = await createProject(form.title, form.contractorEmail)
      if (pErr) throw pErr
      for (let i = 0; i < phases.length; i++) {
        const { error: phErr } = await addPhase(project.id, phases[i].title, Math.round(parseFloat(phases[i].amount) * 100), i + 1)
        if (phErr) throw phErr
      }
      setShowNew(false)
      setForm({ title: '', contractorEmail: '' })
      setPhases([{ title: '', amount: '' }])
      load()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-surface)' }}>
      {/* Top nav */}
      <nav style={{ background: 'var(--color-card)', borderBottom: '1px solid var(--color-border)', padding: '0 32px', height: 60, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none"><circle cx="14" cy="14" r="12.5" stroke="rgba(201,168,76,0.45)" strokeWidth="1.5"/><circle cx="14" cy="14" r="8" stroke="rgba(201,168,76,0.2)" strokeWidth="1"/><circle cx="26" cy="14" r="1.5" fill="rgba(201,168,76,0.25)" stroke="rgba(201,168,76,0.5)" strokeWidth="1"/><circle cx="2" cy="14" r="1.5" fill="rgba(201,168,76,0.25)" stroke="rgba(201,168,76,0.5)" strokeWidth="1"/><circle cx="14" cy="2" r="1.5" fill="rgba(201,168,76,0.25)" stroke="rgba(201,168,76,0.5)" strokeWidth="1"/><circle cx="14" cy="26" r="1.5" fill="rgba(201,168,76,0.25)" stroke="rgba(201,168,76,0.5)" strokeWidth="1"/><circle cx="14" cy="14" r="4.5" fill="rgba(201,168,76,0.08)" stroke="#c9a84c" strokeWidth="1.5"/><line x1="14" y1="14" x2="10" y2="7" stroke="#c9a84c" strokeWidth="1.5" strokeLinecap="round"/><circle cx="14" cy="14" r="1.5" fill="#c9a84c"/></svg>
          <span style={{ fontWeight: 800, fontSize: 16, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--color-text)' }}>ROBB</span>
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ fontSize: 13, color: 'var(--color-muted)' }}>{session.user.email}</span>
          <Link to="/account" style={{ fontSize: 13, color: 'var(--color-accent)', fontWeight: 600, textDecoration: 'none' }}>Account</Link>
          <button onClick={signOut} style={btnGhost}>Sign out</button>
        </div>
      </nav>

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '36px 24px' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.3px' }}>Projects</h1>
            <p style={{ color: 'var(--color-muted)', fontSize: 13, marginTop: 3 }}>Manage your escrow projects and phases.</p>
          </div>
          <button onClick={() => setShowNew(!showNew)} style={btnGreen}>
            {showNew ? 'Cancel' : '+ New Project'}
          </button>
        </div>

        {/* New project form */}
        {showNew && (
          <form onSubmit={handleCreate} style={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius)', padding: 28, marginBottom: 28, boxShadow: 'var(--shadow)' }}>
            <h3 style={{ fontWeight: 800, fontSize: 16, marginBottom: 22, letterSpacing: '-0.2px' }}>New Project</h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <Field label="Project Title">
                <input style={inputStyle} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required placeholder="e.g. Kitchen Remodel — 123 Main St" />
              </Field>
              <Field label="Contractor Email (optional — invite by email)">
                <input style={inputStyle} type="email" value={form.contractorEmail} onChange={e => setForm(f => ({ ...f, contractorEmail: e.target.value }))} placeholder="contractor@example.com" />
              </Field>

              <div>
                <label style={labelStyle}>Phases</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {phases.map((phase, i) => (
                    <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <span style={{ fontSize: 12, color: 'var(--color-muted)', fontWeight: 700, minWidth: 20 }}>{i + 1}</span>
                      <input
                        style={{ ...inputStyle, flex: 2 }}
                        placeholder="Phase title"
                        value={phase.title}
                        onChange={e => setPhases(ps => ps.map((p, j) => j === i ? { ...p, title: e.target.value } : p))}
                        required
                      />
                      <input
                        style={{ ...inputStyle, flex: 1 }}
                        type="number" min="1" step="0.01"
                        placeholder="$ Amount"
                        value={phase.amount}
                        onChange={e => setPhases(ps => ps.map((p, j) => j === i ? { ...p, amount: e.target.value } : p))}
                        required
                      />
                      {phases.length > 1 && (
                        <button type="button" onClick={() => setPhases(ps => ps.filter((_, j) => j !== i))} style={{ background: 'none', border: 'none', color: 'var(--color-muted)', fontSize: 18, cursor: 'pointer', padding: '0 4px', lineHeight: 1 }}>×</button>
                      )}
                    </div>
                  ))}
                </div>
                <button type="button" onClick={() => setPhases(ps => [...ps, { title: '', amount: '' }])} style={{ marginTop: 10, fontSize: 13, color: 'var(--color-accent)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700, padding: 0 }}>
                  + Add Phase
                </button>
              </div>
            </div>

            {error && <div style={{ marginTop: 14, padding: '10px 14px', background: 'rgba(224,82,82,0.1)', border: '1px solid rgba(224,82,82,0.3)', borderRadius: 4, fontSize: 13, color: 'var(--color-danger)' }}>{error}</div>}

            <div style={{ marginTop: 22, display: 'flex', gap: 10 }}>
              <button type="submit" disabled={saving} style={{ ...btnGreen, border: 'none', cursor: 'pointer', opacity: saving ? 0.7 : 1 }}>
                {saving ? 'Creating...' : 'Create Project'}
              </button>
              <button type="button" onClick={() => setShowNew(false)} style={btnGhost}>Cancel</button>
            </div>
          </form>
        )}

        {/* Project list */}
        {loading ? (
          <p style={{ color: 'var(--color-muted)', fontSize: 14 }}>Loading...</p>
        ) : projects.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '64px 24px', background: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius)' }}>
            <div style={{ width: 48, height: 48, background: 'var(--color-accent-light)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><rect x="3" y="10" width="16" height="9" rx="1.5" stroke="#c9a84c" strokeWidth="1.5"/><path d="M8 10V7a3 3 0 016 0v3" stroke="#c9a84c" strokeWidth="1.5" strokeLinecap="round"/></svg>
            </div>
            <p style={{ fontWeight: 700, fontSize: 15, marginBottom: 6 }}>No projects yet</p>
            <p style={{ color: 'var(--color-muted)', fontSize: 13 }}>Create your first project to start managing escrow.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {projects.map(p => <ProjectCard key={p.id} project={p} />)}
          </div>
        )}
      </div>
    </div>
  )
}

function Field({ label, children }) {
  return (
    <div>
      <label style={labelStyle}>{label}</label>
      {children}
    </div>
  )
}

const labelStyle = { display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--color-text)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }
const inputStyle = { width: '100%', padding: '10px 12px', background: 'var(--color-surface)', border: '1.5px solid var(--color-border)', borderRadius: 'var(--radius)', color: 'var(--color-text)', fontSize: 14, outline: 'none' }
const btnGreen = { display: 'inline-block', padding: '9px 18px', background: 'var(--color-accent)', color: '#0d1117', border: 'none', borderRadius: 'var(--radius)', fontWeight: 700, fontSize: 13, cursor: 'pointer', textDecoration: 'none', letterSpacing: '0.01em' }
const btnGhost = { padding: '9px 14px', background: 'transparent', color: 'var(--color-muted)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius)', fontSize: 13, cursor: 'pointer', fontWeight: 600 }
