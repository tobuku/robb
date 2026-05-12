import { useEffect, useState } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native'
import { supabase } from '../../lib/supabase'

export default function InvestorProfileScreen() {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      setUser(user)
      const { data } = await supabase.from('users').select('role, bio').eq('id', user.id).single()
      setProfile(data)
    })
  }, [])

  async function handleSignOut() {
    Alert.alert('Sign out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => supabase.auth.signOut() },
    ])
  }

  return (
    <View style={s.container}>
      <View style={s.card}>
        <Text style={s.label}>Email</Text>
        <Text style={s.value}>{user?.email ?? '—'}</Text>
      </View>
      <View style={s.card}>
        <Text style={s.label}>Role</Text>
        <Text style={s.value}>Investor</Text>
      </View>
      <View style={s.card}>
        <Text style={s.label}>Account Management</Text>
        <Text style={s.value}>Update email, password, and avatar on the web app.</Text>
      </View>
      <TouchableOpacity style={s.signOut} onPress={handleSignOut}>
        <Text style={s.signOutText}>Sign Out</Text>
      </TouchableOpacity>
    </View>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f1117', padding: 20 },
  card: { backgroundColor: '#1a1d27', borderRadius: 8, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: '#2a2d3e' },
  label: { color: '#8b8fa8', fontSize: 12, marginBottom: 4, fontWeight: '500' },
  value: { color: '#e8eaf6', fontSize: 15 },
  signOut: { marginTop: 20, padding: 15, borderRadius: 8, borderWidth: 1, borderColor: '#ef444455', alignItems: 'center' },
  signOutText: { color: '#ef4444', fontWeight: '600', fontSize: 15 },
})
