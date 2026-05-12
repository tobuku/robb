export default function SubmissionViewer({ submission }) {
  if (!submission) return null
  const media = submission.media ?? []

  return (
    <div style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius)', overflow: 'hidden', background: 'var(--color-card)', boxShadow: 'var(--shadow-sm)' }}>
      <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--color-border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <p style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-muted)', marginBottom: 4 }}>Submission Proof</p>
            <p style={{ fontSize: 13, color: 'var(--color-muted)' }}>
              Submitted {new Date(submission.submitted_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
          <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20, textTransform: 'uppercase', letterSpacing: '0.04em', background: submission.status === 'approved' ? 'rgba(58,168,118,0.15)' : 'rgba(201,168,76,0.15)', color: submission.status === 'approved' ? '#3aa876' : '#c9a84c' }}>
            {submission.status}
          </span>
        </div>
        {submission.notes && (
          <p style={{ marginTop: 12, fontSize: 14, color: 'var(--color-text)', lineHeight: 1.6, paddingLeft: 12, borderLeft: '3px solid var(--color-accent)' }}>{submission.notes}</p>
        )}
      </div>

      {media.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 2, background: 'var(--color-surface)', padding: 2 }}>
          {media.map(item => {
            const isVideo = /\.(mp4|mov|webm)$/i.test(item.file_url)
            return (
              <div key={item.id} style={{ position: 'relative', aspectRatio: '1', overflow: 'hidden', background: 'var(--color-surface-2)' }}>
                {isVideo ? (
                  <video src={item.file_url} controls style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <img src={item.file_url} alt="Proof" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                )}
                {(item.lat && item.lng) && (
                  <a
                    href={`https://maps.google.com/?q=${item.lat},${item.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ position: 'absolute', bottom: 6, left: 6, background: 'rgba(0,0,0,0.65)', color: '#fff', fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 4 }}
                  >
                    GPS
                  </a>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        <p style={{ padding: '16px 20px', color: 'var(--color-muted)', fontSize: 14 }}>No media attached.</p>
      )}
    </div>
  )
}
