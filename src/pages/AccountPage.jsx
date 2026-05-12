import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { getProfile, updateProfile, updateUserEmail, updateUserPassword, uploadAvatar, signOut } from '../lib/supabase.js'

export default function AccountPage({ session }) {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  // Avatar
  const [avatarUploading, setAvatarUploading] = useState(false)
  const [avatarUrl, setAvatarUrl] = useState(null)
  const fileRef = useRef()

  // Bio
  const [bio, setBio] = useState('')
  const [bioSaving, setBioSaving] = useState(false)
  const [bioMsg, setBioMsg] = useState(null)

  // Email
  const [email, setEmail] = useState('')
  const [emailSaving, setEmailSaving] = useState(false)
  const [emailMsg, setEmailMsg] = useState(null)

  // Password
  const [currentPw, setCurrentPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [pwSaving, setPwSaving] = useState(false)
  const [pwMsg, setPwMsg] = useState(null)

  useEffect(() => {
    getProfile(session.user.id).then(({ data }) => {
      if (data) {
        setProfile(data)
        setBio(data.bio ?? '')
        setEmail(data.email ?? session.user.email)
        setAvatarUrl(data.avatar_url ?? null)
      }
      setLoading(false)
    })
  }, [])

  async function handleAvatarChange(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setAvatarUploading(true)
    const { publicUrl, error } = await uploadAvatar(session.user.id, file)
    if (error) {
      alert('Upload failed: ' + error.message)
    } else {
      setAvatarUrl(publicUrl)
      await updateProfile(session.user.id, { bio, avatar_url: publicUrl })
    }
    setAvatarUploading(false)
  }

  async function handleBioSave(e) {
    e.preventDefault()
    setBioSaving(true)
    setBioMsg(null)
    const { error } = await updateProfile(session.user.id, { bio, avatar_url: avatarUrl })
    setBioSaving(false)
    setBioMsg(error ? { type: 'error', text: error.message } : { type: 'ok', text: 'Bio saved.' })
  }

  async function handleEmailSave(e) {
    e.preventDefault()
    setEmailSaving(true)
    setEmailMsg(null)
    const { error } = await updateUserEmail(email)
    setEmailSaving(false)
    setEmailMsg(error
      ? { type: 'error', text: error.message }
      : { type: 'ok', text: 'Confirmation sent to new email address.' }
    )
  }

  async function handlePasswordSave(e) {
    e.preventDefault()
    setPwMsg(null)
    if (newPw !== confirmPw) {
      setPwMsg({ type: 'error', text: 'Passwords do not match.' })
      return
    }
    if (newPw.length < 8) {
      setPwMsg({ type: 'error', text: 'Password must be at least 8 characters.' })
      return
    }
    setPwSaving(true)
    const { error } = await updateUserPassword(newPw)
    setPwSaving(false)
    if (error) {
      setPwMsg({ type: 'error', text: error.message })
    } else {
      setPwMsg({ type: 'ok', text: 'Password updated.' })
      setCurrentPw('')
      setNewPw('')
      setConfirmPw('')
    }
  }

  const isContractor = profile?.role === 'contractor'
  const initials = (session.user.email ?? '?')[0].toUpperCase()

  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-surface)' }}>
      {/* Nav */}
      <nav style={{ background: 'var(--color-card)', borderBottom: '1px solid var(--color-border)', padding: '0 32px', height: 60, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none"><circle cx="14" cy="14" r="12.5" stroke="rgba(201,168,76,0.45)" strokeWidth="1.5"/><circle cx="14" cy="14" r="8" stroke="rgba(201,168,76,0.2)" strokeWidth="1"/><circle cx="26" cy="14" r="1.5" fill="rgba(201,168,76,0.25)" stroke="rgba(201,168,76,0.5)" strokeWidth="1"/><circle cx="2" cy="14" r="1.5" fill="rgba(201,168,76,0.25)" stroke="rgba(201,168,76,0.5)" strokeWidth="1"/><circle cx="14" cy="2" r="1.5" fill="rgba(201,168,76,0.25)" stroke="rgba(201,168,76,0.5)" strokeWidth="1"/><circle cx="14" cy="26" r="1.5" fill="rgba(201,168,76,0.25)" stroke="rgba(201,168,76,0.5)" strokeWidth="1"/><circle cx="14" cy="14" r="4.5" fill="rgba(201,168,76,0.08)" stroke="#c9a84c" strokeWidth="1.5"/><line x1="14" y1="14" x2="10" y2="7" stroke="#c9a84c" strokeWidth="1.5" strokeLinecap="round"/><circle cx="14" cy="14" r="1.5" fill="#c9a84c"/></svg>
          <span style={{ fontWeight: 800, fontSize: 16, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--color-text)' }}>ROBB</span>
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Link to="/" style={{ fontSize: 13, color: 'var(--color-accent)', fontWeight: 600, textDecoration: 'none' }}>
            {isContractor ? 'My Work' : 'Projects'}
          </Link>
          <button onClick={signOut} style={btnGhost}>Sign out</button>
        </div>
      </nav>

      <div style={{ maxWidth: 620, margin: '0 auto', padding: '36px 24px' }}>
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.3px' }}>My Account</h1>
          <p style={{ color: 'var(--color-muted)', fontSize: 13, marginTop: 3 }}>Manage your profile, email, and password.</p>
        </div>

        {loading ? (
          <p style={{ color: 'var(--color-muted)', fontSize: 14 }}>Loading...</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

            {/* Avatar */}
            <section style={card}>
              <h2 style={sectionTitle}>Profile Picture</h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                <div
                  onClick={() => fileRef.current?.click()}
                  style={{
                    width: 72, height: 72, borderRadius: '50%', cursor: 'pointer', overflow: 'hidden', flexShrink: 0,
                    background: avatarUrl ? 'transparent' : 'var(--color-accent)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    border: '2px solid var(--color-border)',
                    position: 'relative',
                  }}
                >
                  {avatarUrl
                    ? <img src={avatarUrl} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <span style={{ color: '#0d1117', fontWeight: 800, fontSize: 26 }}>{initials}</span>
                  }
                  {avatarUploading && (
                    <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <span style={{ color: '#fff', fontSize: 11, fontWeight: 700 }}>...</span>
                    </div>
                  )}
                </div>
                <div>
                  <button onClick={() => fileRef.current?.click()} style={btnSecondary} disabled={avatarUploading}>
                    {avatarUploading ? 'Uploading...' : 'Change Photo'}
                  </button>
                  <p style={{ fontSize: 12, color: 'var(--color-muted)', marginTop: 6 }}>JPG or PNG. Click the photo or the button.</p>
                </div>
                <input ref={fileRef} type="file" accept="image/jpeg,image/png" style={{ display: 'none' }} onChange={handleAvatarChange} />
              </div>
            </section>

            {/* Bio — contractors only */}
            {isContractor && (
              <section style={card}>
                <h2 style={sectionTitle}>Bio</h2>
                <form onSubmit={handleBioSave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <textarea
                    value={bio}
                    onChange={e => setBio(e.target.value)}
                    rows={4}
                    maxLength={500}
                    placeholder="Briefly describe your trade, years of experience, or service area..."
                    style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit' }}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <button type="submit" disabled={bioSaving} style={btnGreen}>{bioSaving ? 'Saving...' : 'Save Bio'}</button>
                    {bioMsg && <span style={{ fontSize: 13, color: bioMsg.type === 'ok' ? 'var(--color-accent)' : 'var(--color-danger)' }}>{bioMsg.text}</span>}
                  </div>
                </form>
              </section>
            )}

            {/* Email */}
            <section style={card}>
              <h2 style={sectionTitle}>Email Address</h2>
              <form onSubmit={handleEmailSave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  style={inputStyle}
                />
                <p style={{ fontSize: 12, color: 'var(--color-muted)' }}>A confirmation will be sent to the new address before it takes effect.</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <button type="submit" disabled={emailSaving} style={btnGreen}>{emailSaving ? 'Sending...' : 'Update Email'}</button>
                  {emailMsg && <span style={{ fontSize: 13, color: emailMsg.type === 'ok' ? 'var(--color-accent)' : 'var(--color-danger)' }}>{emailMsg.text}</span>}
                </div>
              </form>
            </section>

            {/* Password */}
            <section style={card}>
              <h2 style={sectionTitle}>Change Password</h2>
              <form onSubmit={handlePasswordSave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label style={labelStyle}>New Password</label>
                  <input type="password" value={newPw} onChange={e => setNewPw(e.target.value)} required minLength={8} placeholder="Min. 8 characters" style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Confirm New Password</label>
                  <input type="password" value={confirmPw} onChange={e => setConfirmPw(e.target.value)} required minLength={8} placeholder="Repeat new password" style={inputStyle} />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <button type="submit" disabled={pwSaving} style={btnGreen}>{pwSaving ? 'Saving...' : 'Change Password'}</button>
                  {pwMsg && <span style={{ fontSize: 13, color: pwMsg.type === 'ok' ? 'var(--color-accent)' : 'var(--color-danger)' }}>{pwMsg.text}</span>}
                </div>
              </form>
            </section>

          </div>
        )}
      </div>
    </div>
  )
}

const card = { background: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius)', padding: '24px 28px', boxShadow: 'var(--shadow-sm)' }
const sectionTitle = { fontSize: 14, fontWeight: 800, letterSpacing: '-0.1px', marginBottom: 16 }
const labelStyle = { display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--color-text)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }
const inputStyle = { width: '100%', padding: '10px 12px', background: 'var(--color-surface)', border: '1.5px solid var(--color-border)', borderRadius: 'var(--radius)', color: 'var(--color-text)', fontSize: 14, outline: 'none', boxSizing: 'border-box' }
const btnGreen = { display: 'inline-block', padding: '9px 18px', background: 'var(--color-accent)', color: '#0d1117', border: 'none', borderRadius: 'var(--radius)', fontWeight: 700, fontSize: 13, cursor: 'pointer' }
const btnSecondary = { padding: '8px 14px', background: 'var(--color-surface)', color: 'var(--color-text)', border: '1.5px solid var(--color-border)', borderRadius: 'var(--radius)', fontWeight: 700, fontSize: 13, cursor: 'pointer' }
const btnGhost = { padding: '8px 14px', background: 'transparent', color: 'var(--color-muted)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius)', fontSize: 13, cursor: 'pointer', fontWeight: 600 }
