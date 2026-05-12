import { useEffect, useState } from 'react'
import { Stack, useRouter, useSegments } from 'expo-router'
import { supabase } from '../lib/supabase'

export default function RootLayout() {
  const [session, setSession] = useState(null)
  const [role, setRole] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const router = useRouter()
  const segments = useSegments()

  async function fetchRole(userId) {
    const { data } = await supabase
      .from('users')
      .select('role')
      .eq('id', userId)
      .single()
    return data?.role ?? 'contractor'
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setSession(session)
      if (session) {
        const r = await fetchRole(session.user.id)
        setRole(r)
      }
      setLoaded(true)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setSession(session)
      if (session) {
        const r = await fetchRole(session.user.id)
        setRole(r)
      } else {
        setRole(null)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!loaded) return
    const inAuth = segments[0] === '(auth)'
    const inInvestor = segments[0] === '(investor)'
    const inTabs = segments[0] === '(tabs)'

    if (!session && !inAuth) {
      router.replace('/(auth)/login')
    } else if (session && role === 'investor' && !inInvestor) {
      router.replace('/(investor)')
    } else if (session && role === 'contractor' && !inTabs) {
      router.replace('/(tabs)')
    } else if (session && inAuth) {
      router.replace(role === 'investor' ? '/(investor)' : '/(tabs)')
    }
  }, [session, loaded, role, segments])

  return (
    <Stack screenOptions={{ headerStyle: { backgroundColor: '#1a1d27' }, headerTintColor: '#e8eaf6', contentStyle: { backgroundColor: '#0f1117' } }}>
      <Stack.Screen name="(auth)/login" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="(investor)" options={{ headerShown: false }} />
    </Stack>
  )
}
