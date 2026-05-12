import { useEffect, useState } from 'react'
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native'
import { useRouter } from 'expo-router'
import { supabase } from '../../lib/supabase'

export default function ProjectsScreen() {
  const [projects, setProjects] = useState([])
  const [refreshing, setRefreshing] = useState(false)
  const router = useRouter()

  async function load() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase
      .from('projects')
      .select('*, phases(*)')
      .eq('contractor_id', user.id)
      .order('created_at', { ascending: false })
    setProjects(data ?? [])
  }

  useEffect(() => { load() }, [])

  async function onRefresh() {
    setRefreshing(true)
    await load()
    setRefreshing(false)
  }

  const pendingSubmit = projects.flatMap(p =>
    (p.phases ?? []).filter(ph => ph.status === 'funded')
  )

  return (
    <View style={s.container}>
      {pendingSubmit.length > 0 && (
        <View style={s.banner}>
          <Text style={s.bannerText}>{pendingSubmit.length} phase(s) ready to submit</Text>
        </View>
      )}

      <FlatList
        data={projects}
        keyExtractor={item => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4f6ef7" />}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        ListEmptyComponent={
          <View style={s.empty}>
            <Text style={s.emptyText}>No projects assigned yet.</Text>
            <Text style={s.emptySubText}>Ask your investor to add you by email.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const phases = item.phases ?? []
          const funded = phases.filter(p => p.status === 'funded').length
          return (
            <TouchableOpacity style={s.card} onPress={() => router.push(`/project/${item.id}`)}>
              <Text style={s.cardTitle}>{item.title}</Text>
              <Text style={s.cardSub}>{funded > 0 ? `${funded} phase(s) ready to submit` : `${phases.length} phase(s)`}</Text>
              {funded > 0 && <View style={s.dot} />}
            </TouchableOpacity>
          )
        }}
      />
    </View>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f1117' },
  banner: { backgroundColor: 'rgba(79,110,247,0.15)', padding: 12, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(79,110,247,0.3)' },
  bannerText: { color: '#4f6ef7', fontWeight: '600', fontSize: 13 },
  card: { backgroundColor: '#1a1d27', borderRadius: 8, padding: 16, borderWidth: 1, borderColor: '#2a2d3e', position: 'relative' },
  cardTitle: { color: '#e8eaf6', fontWeight: '600', fontSize: 15, marginBottom: 4 },
  cardSub: { color: '#8b8fa8', fontSize: 13 },
  dot: { position: 'absolute', top: 14, right: 14, width: 8, height: 8, borderRadius: 4, backgroundColor: '#4f6ef7' },
  empty: { flex: 1, alignItems: 'center', paddingTop: 60 },
  emptyText: { color: '#8b8fa8', fontSize: 15 },
  emptySubText: { color: '#8b8fa8', fontSize: 13, marginTop: 4 },
})
