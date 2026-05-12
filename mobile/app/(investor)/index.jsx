import { useEffect, useState } from 'react'
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native'
import { useRouter } from 'expo-router'
import { supabase } from '../../lib/supabase'

const STATUS_PRIORITY = { submitted: 0, funded: 1, pending: 2, approved: 3, released: 3 }

export default function InvestorProjectsScreen() {
  const [projects, setProjects] = useState([])
  const [refreshing, setRefreshing] = useState(false)
  const router = useRouter()

  async function load() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase
      .from('projects')
      .select('*, phases(*)')
      .eq('investor_id', user.id)
      .order('created_at', { ascending: false })
    setProjects(data ?? [])
  }

  useEffect(() => { load() }, [])

  async function onRefresh() {
    setRefreshing(true)
    await load()
    setRefreshing(false)
  }

  function getProjectAlert(phases) {
    if (phases.some(p => p.status === 'submitted')) return { label: 'Needs Review', color: '#f59e0b' }
    if (phases.some(p => p.status === 'pending')) return { label: 'Awaiting Funding', color: '#4f6ef7' }
    return null
  }

  return (
    <View style={s.container}>
      <FlatList
        data={projects}
        keyExtractor={item => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4f6ef7" />}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        ListEmptyComponent={
          <View style={s.empty}>
            <Text style={s.emptyText}>No projects yet.</Text>
            <Text style={s.emptySubText}>Create a project on the web app to get started.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const phases = item.phases ?? []
          const alert = getProjectAlert(phases)
          const done = phases.filter(p => p.status === 'approved' || p.status === 'released').length
          return (
            <TouchableOpacity style={s.card} onPress={() => router.push(`/investor/project/${item.id}`)}>
              <View style={{ flex: 1 }}>
                <Text style={s.cardTitle}>{item.title}</Text>
                <Text style={s.cardSub}>{phases.length} phase{phases.length !== 1 ? 's' : ''} · {done} completed</Text>
              </View>
              {alert && (
                <View style={[s.badge, { backgroundColor: alert.color + '22', borderColor: alert.color + '55' }]}>
                  <Text style={[s.badgeText, { color: alert.color }]}>{alert.label}</Text>
                </View>
              )}
            </TouchableOpacity>
          )
        }}
      />
    </View>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f1117' },
  card: { backgroundColor: '#1a1d27', borderRadius: 8, padding: 16, borderWidth: 1, borderColor: '#2a2d3e', flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardTitle: { color: '#e8eaf6', fontWeight: '600', fontSize: 15, marginBottom: 4 },
  cardSub: { color: '#8b8fa8', fontSize: 13 },
  badge: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
  badgeText: { fontSize: 11, fontWeight: '600' },
  empty: { flex: 1, alignItems: 'center', paddingTop: 60 },
  emptyText: { color: '#8b8fa8', fontSize: 15 },
  emptySubText: { color: '#8b8fa8', fontSize: 13, marginTop: 4, textAlign: 'center' },
})
