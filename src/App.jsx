import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase.js'
import Dashboard from './pages/Dashboard.jsx'
import ProjectDetail from './pages/ProjectDetail.jsx'
import ContractorDashboard from './pages/ContractorDashboard.jsx'
import SubmitPhase from './pages/SubmitPhase.jsx'
import AccountPage from './pages/AccountPage.jsx'
import AuthPage from './pages/AuthPage.jsx'

function ProtectedRoute({ session, children }) {
  if (!session) return <Navigate to="/auth" replace />
  return children
}

export default function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', color: 'var(--color-muted)', background: 'var(--color-bg)' }}>Loading...</div>

  const role = session?.user?.user_metadata?.role

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/auth" element={session ? <Navigate to="/" replace /> : <AuthPage />} />

        <Route path="/" element={
          <ProtectedRoute session={session}>
            {role === 'contractor' ? <ContractorDashboard session={session} /> : <Dashboard session={session} />}
          </ProtectedRoute>
        } />

        <Route path="/projects/:projectId" element={
          <ProtectedRoute session={session}>
            <ProjectDetail session={session} />
          </ProtectedRoute>
        } />

        <Route path="/projects/:projectId/phases/:phaseId/submit" element={
          <ProtectedRoute session={session}>
            <SubmitPhase session={session} />
          </ProtectedRoute>
        } />

        <Route path="/account" element={
          <ProtectedRoute session={session}>
            <AccountPage session={session} />
          </ProtectedRoute>
        } />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
