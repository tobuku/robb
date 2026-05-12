import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Auth helpers
export async function signUp(email, password, role) {
  return supabase.auth.signUp({
    email,
    password,
    options: { data: { role } },
  })
}

export async function signIn(email, password) {
  return supabase.auth.signInWithPassword({ email, password })
}

export async function signOut() {
  return supabase.auth.signOut()
}

export async function resetPassword(email) {
  return supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`,
  })
}

// Project helpers
export async function createProject(title, contractorEmail) {
  const { data: { user } } = await supabase.auth.getUser()

  // Look up contractor by email if provided
  let contractorId = null
  if (contractorEmail) {
    const { data } = await supabase
      .from('users')
      .select('id')
      .eq('email', contractorEmail)
      .eq('role', 'contractor')
      .single()
    contractorId = data?.id ?? null
  }

  return supabase.from('projects').insert({
    title,
    investor_id: user.id,
    contractor_id: contractorId,
    status: 'active',
  }).select().single()
}

export async function getProjects(role, userId) {
  const column = role === 'contractor' ? 'contractor_id' : 'investor_id'
  return supabase.from('projects').select('*, phases(*)').eq(column, userId).order('created_at', { ascending: false })
}

export async function getProject(projectId) {
  return supabase.from('projects').select('*, phases(*, submissions(*, media(*)))').eq('id', projectId).single()
}

export async function addPhase(projectId, title, amount, order) {
  return supabase.from('phases').insert({
    project_id: projectId,
    title,
    amount,
    status: 'pending',
    order,
  }).select().single()
}

// Submission helpers
export async function submitPhase(phaseId, notes) {
  const { data: { user } } = await supabase.auth.getUser()
  const { data, error } = await supabase.from('submissions').insert({
    phase_id: phaseId,
    contractor_id: user.id,
    notes,
    status: 'pending',
  }).select().single()
  if (error) return { data, error }
  await supabase.from('phases').update({ status: 'submitted' }).eq('id', phaseId)
  return { data, error: null }
}

export async function uploadMedia(submissionId, file, lat, lng) {
  const ext = file.name.split('.').pop()
  const path = `${submissionId}/${Date.now()}.${ext}`

  const { error: uploadError } = await supabase.storage.from('submission-media').upload(path, file)
  if (uploadError) return { error: uploadError }

  const { data: { publicUrl } } = supabase.storage.from('submission-media').getPublicUrl(path)

  return supabase.from('media').insert({
    submission_id: submissionId,
    file_url: publicUrl,
    lat: lat ?? null,
    lng: lng ?? null,
    captured_at: new Date().toISOString(),
  }).select().single()
}

// Account helpers
export async function getProfile(userId) {
  return supabase.from('users').select('email, role, bio, avatar_url').eq('id', userId).single()
}

export async function updateProfile(userId, { bio, avatar_url }) {
  return supabase.from('users').update({ bio, avatar_url }).eq('id', userId)
}

export async function updateUserEmail(email) {
  return supabase.auth.updateUser({ email })
}

export async function updateUserPassword(password) {
  return supabase.auth.updateUser({ password })
}

export async function uploadAvatar(userId, file) {
  const ext = file.name.split('.').pop()
  const path = `${userId}/avatar.${ext}`
  const { error: uploadError } = await supabase.storage.from('avatars').upload(path, file, { upsert: true })
  if (uploadError) return { error: uploadError }
  const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path)
  return { publicUrl }
}

export async function approvePhase(phaseId, submissionId) {
  const [phaseUpdate, submissionUpdate] = await Promise.all([
    supabase.from('phases').update({ status: 'approved' }).eq('id', phaseId),
    supabase.from('submissions').update({ status: 'approved' }).eq('id', submissionId),
  ])
  return { phaseUpdate, submissionUpdate }
}
