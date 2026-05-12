import { Link } from 'react-router-dom'

const STATUS_COLORS = {
  active:    { text: '#c9a84c', bg: 'rgba(201,168,76,0.12)' },
  complete:  { text: '#3aa876', bg: 'rgba(58,168,118,0.12)' },
  disputed:  { text: '#e05252', bg: 'rgba(224,82,82,0.12)' },
  pending:   { text: '#7a8aab', bg: 'rgba(122,138,171,0.12)' },
}

export default function ProjectCard({ project }) {
  const phases = project.phases ?? []
  const totalPhases = phases.length
  const completedPhases = phases.filter(p => p.status === 'released').length
  const totalAmount = phases.reduce((sum, p) => sum + (p.amount ?? 0), 0)
  const releasedAmount = phases.filter(p => p.status === 'released').reduce((sum, p) => sum + (p.amount ?? 0), 0)
  const pct = totalPhases > 0 ? (completedPhases / totalPhases) * 100 : 0
  const statusStyle = STATUS_COLORS[project.status] ?? { text: '#6b7280', bg: '#f3f4f6' }

  return (
    <Link to={`/projects/${project.id}`} style={{ textDecoration: 'none' }}>
      <div style={{
        background: 'var(--color-card)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius)',
        padding: '20px 24px',
        transition: 'box-shadow 0.15s, border-color 0.15s',
        cursor: 'pointer',
        boxShadow: 'var(--shadow-sm)',
      }}
        onMouseEnter={e => { e.currentTarget.style.boxShadow = 'var(--shadow)'; e.currentTarget.style.borderColor = '#3d4f70' }}
        onMouseLeave={e => { e.currentTarget.style.boxShadow = 'var(--shadow-sm)'; e.currentTarget.style.borderColor = 'var(--color-border)' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--color-text)', lineHeight: 1.3 }}>{project.title}</h3>
          <span style={{
            fontSize: 11,
            fontWeight: 700,
            color: statusStyle.text,
            background: statusStyle.bg,
            padding: '3px 10px',
            borderRadius: 20,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            flexShrink: 0,
            marginLeft: 12,
          }}>
            {project.status}
          </span>
        </div>

        <div style={{ display: 'flex', gap: 20, color: 'var(--color-muted)', fontSize: 13, marginBottom: 14 }}>
          <span>{completedPhases} / {totalPhases} phases complete</span>
          <span style={{ borderLeft: '1px solid var(--color-border)', paddingLeft: 20 }}>
            ${(releasedAmount / 100).toLocaleString()} of ${(totalAmount / 100).toLocaleString()} released
          </span>
        </div>

        <div style={{ height: 3, background: 'var(--color-surface-2)', borderRadius: 2, overflow: 'hidden' }}>
          <div style={{
            height: '100%',
            width: `${pct}%`,
            background: 'var(--color-accent)',
            borderRadius: 2,
            transition: 'width 0.4s ease',
          }} />
        </div>
      </div>
    </Link>
  )
}
