import { useRef, useState } from 'react'
import { uploadMedia } from '../lib/supabase.js'

export default function MediaUpload({ submissionId, onUploaded }) {
  const inputRef = useRef(null)
  const [uploads, setUploads] = useState([])
  const [uploading, setUploading] = useState(false)

  function getGeoLocation() {
    return new Promise((resolve) => {
      if (!navigator.geolocation) return resolve({ lat: null, lng: null })
      navigator.geolocation.getCurrentPosition(
        pos => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => resolve({ lat: null, lng: null }),
        { timeout: 5000 }
      )
    })
  }

  async function handleFiles(e) {
    const files = Array.from(e.target.files)
    if (!files.length) return
    setUploading(true)
    const { lat, lng } = await getGeoLocation()
    const results = []
    for (const file of files) {
      const preview = URL.createObjectURL(file)
      setUploads(prev => [...prev, { name: file.name, preview, status: 'uploading' }])
      const { data, error } = await uploadMedia(submissionId, file, lat, lng)
      setUploads(prev => prev.map(u => u.name === file.name ? { ...u, status: error ? 'error' : 'done' } : u))
      if (!error) results.push(data)
    }
    setUploading(false)
    onUploaded?.(results)
    e.target.value = ''
  }

  return (
    <div>
      <input ref={inputRef} type="file" accept="image/*,video/*" multiple capture="environment" onChange={handleFiles} style={{ display: 'none' }} />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        style={{
          width: '100%',
          padding: '14px',
          background: 'var(--color-surface)',
          border: '1.5px dashed var(--color-border)',
          borderRadius: 'var(--radius)',
          color: uploading ? 'var(--color-muted)' : 'var(--color-accent)',
          fontSize: 14,
          fontWeight: 700,
          cursor: uploading ? 'default' : 'pointer',
          transition: 'border-color 0.15s',
        }}
        onMouseEnter={e => !uploading && (e.currentTarget.style.borderColor = 'var(--color-accent)')}
        onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--color-border)')}
      >
        {uploading ? 'Uploading...' : '+ Add Photos / Video'}
      </button>

      {uploads.length > 0 && (
        <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {uploads.map((u, i) => (
            <div key={i} style={{ position: 'relative', width: 76, height: 76, borderRadius: 'var(--radius)', overflow: 'hidden', border: '1px solid var(--color-border)' }}>
              <img src={u.preview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              {u.status !== 'done' && (
                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.7)', fontSize: 11, fontWeight: 700, color: u.status === 'error' ? 'var(--color-danger)' : 'var(--color-text)' }}>
                  {u.status === 'error' ? 'Error' : '...'}
                </div>
              )}
              {u.status === 'done' && (
                <div style={{ position: 'absolute', bottom: 4, right: 4, width: 18, height: 18, background: 'var(--color-accent)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M2 5l2 2 4-4" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
