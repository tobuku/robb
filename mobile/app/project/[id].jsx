import { useEffect, useState } from 'react'
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ScrollView } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { supabase } from '../../lib/supabase'

const STATUS_COLORS = {
  pending: '#8b8fa8',
  funded: '#4f6ef7',
  submitted: '#f59e0b',
  approved: '#22c55e',
  released: '#22c55e',
  disputed: '#ef4444',
}

export default function ProjectScreen() {
  const { id } = useLocalSearchParams()
  const router = useRouter()
  const [project, setProject] = useState(null)

  useEffect(() => {
    supabase
      .from('projects')
      .select('*, phases(*, submissions(*))')
      .eq('id', id)
      .single()
      .then(({ data }) => setProject(data))
  }, [id])

  if (!project) {
    return <View style={s.center}><Text style={s.muted}>Loading...</Text></View>
  }

  return (
    <ScrollView style={s.container} contentContainerStyle={{ padding: 20 }}>
      <Text style={s.title}>{project.title}</Text>
      <Text style={s.muted}>Tap a funded phase to submit your proof of completion.</Text>

      <View style={{ marginTop: 20, gap: 10 }}>
        {(project.phases ?? []).map((phase, i) => (
          <TouchableOpacity
            key={phase.id}
            style={[s.phase, phase.status !== 'funded' && s.phaseDisabled]}
            onPress={() => phase.status === 'funded' && router.push(`/submit/${phase.id}?projectId=${id}`)}
            disabled={phase.status !== 'funded'}
          >
            <View>
              <Text style={s.phaseTitle}>Phase {i + 1}: {phase.title}</Text>
              <Text style={s.phaseAmount}>${(phase.amount / 100).toLocaleString()}</Text>
            </View>
            <Text style={[s.status, { color: STATUS_COLORS[phase.status] ?? '#8b8fa8' }]}>
              {phase.status}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f1117' },
  center: { flex: 1, backgroundColor: '#0f1117', alignItems: 'center', justifyContent: 'center' },
  title: { color: '#e8eaf6', fontSize: 20, fontWeight: '700', marginBottom: 6 },
  muted: { color: '#8b8fa8', fontSize: 13 },
  phase: { backgroundColor: '#1a1d27', borderRadius: 8, padding: 16, borderWidth: 1, borderColor: '#2a2d3e', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  phaseDisabled: { opacity: 0.5 },
  phaseTitle: { color: '#e8eaf6', fontWeight: '600', fontSize: 14 },
  phaseAmount: { color: '#8b8fa8', fontSize: 13, marginTop: 2 },
  status: { fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
})
