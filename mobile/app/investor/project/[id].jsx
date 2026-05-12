import { useEffect, useState } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Alert, Modal, Image, Linking, ActivityIndicator,
} from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { supabase } from '../../../lib/supabase'

const STATUS_COLORS = {
  pending: '#8b8fa8',
  funded: '#4f6ef7',
  submitted: '#f59e0b',
  approved: '#22c55e',
  released: '#22c55e',
  disputed: '#ef4444',
}

export default function InvestorProjectScreen() {
  const { id } = useLocalSearchParams()
  const [project, setProject] = useState(null)
  const [proofModal, setProofModal] = useState(null) // { phase, submission, media }
  const [releasing, setReleasing] = useState(null) // phaseId being processed

  async function load() {
    const { data } = await supabase
      .from('projects')
      .select('*, phases(*, submissions(*, media(*)))')
      .eq('id', id)
      .single()
    setProject(data)
  }

  useEffect(() => { load() }, [id])

  async function openProof(phase) {
    const submission = (phase.submissions ?? []).find(s => s.status === 'pending' || s.status === 'approved')
    if (!submission) return
    const { data: media } = await supabase
      .from('media')
      .select('*')
      .eq('submission_id', submission.id)
    setProofModal({ phase, submission, media: media ?? [] })
  }

  async function approveAndRelease(phase) {
    Alert.alert(
      'Approve & Release Funds',
      `Release $${(phase.amount / 100).toLocaleString()} to the contractor?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Release',
          style: 'default',
          onPress: async () => {
            setReleasing(phase.id)
            try {
              const submission = (phase.submissions ?? []).find(s => s.status === 'pending')
              if (submission) {
                await supabase.from('submissions').update({ status: 'approved' }).eq('id', submission.id)
              }
              await supabase.from('phases').update({ status: 'approved' }).eq('id', phase.id)
              const { error } = await supabase.functions.invoke('release-funds', {
                body: { phaseId: phase.id },
              })
              if (error) throw error
              setProofModal(null)
              await load()
              Alert.alert('Funds Released', 'The contractor will receive payment shortly.')
            } catch (err) {
              Alert.alert('Error', err.message)
            } finally {
              setReleasing(null)
            }
          },
        },
      ]
    )
  }

  if (!project) {
    return <View style={s.center}><ActivityIndicator color="#4f6ef7" /></View>
  }

  const phases = project.phases ?? []

  return (
    <ScrollView style={s.container} contentContainerStyle={{ padding: 20 }}>
      <Text style={s.title}>{project.title}</Text>

      <View style={{ gap: 12, marginTop: 16 }}>
        {phases.map((phase, i) => {
          const hasSubmission = (phase.submissions ?? []).length > 0
          const isSubmitted = phase.status === 'submitted'
          const isDone = phase.status === 'approved' || phase.status === 'released'

          return (
            <View key={phase.id} style={s.phaseCard}>
              <View style={s.phaseHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={s.phaseTitle}>Phase {i + 1}: {phase.title}</Text>
                  <Text style={s.phaseAmount}>${(phase.amount / 100).toLocaleString()}</Text>
                </View>
                <Text style={[s.status, { color: STATUS_COLORS[phase.status] ?? '#8b8fa8' }]}>
                  {phase.status}
                </Text>
              </View>

              {phase.status === 'pending' && (
                <View style={s.fundNote}>
                  <Text style={s.fundNoteText}>Fund this phase via the web app at robb.app</Text>
                </View>
              )}

              {isSubmitted && (
                <View style={s.actions}>
                  <TouchableOpacity style={s.viewBtn} onPress={() => openProof(phase)}>
                    <Text style={s.viewBtnText}>View Proof</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[s.releaseBtn, releasing === phase.id && s.btnDisabled]}
                    onPress={() => approveAndRelease(phase)}
                    disabled={releasing === phase.id}
                  >
                    {releasing === phase.id
                      ? <ActivityIndicator color="#fff" size="small" />
                      : <Text style={s.releaseBtnText}>Approve & Release</Text>
                    }
                  </TouchableOpacity>
                </View>
              )}

              {isDone && (
                <View style={s.doneRow}>
                  <Text style={s.doneText}>Completed</Text>
                </View>
              )}
            </View>
          )
        })}
      </View>

      {/* Proof Modal */}
      <Modal visible={!!proofModal} animationType="slide" presentationStyle="pageSheet">
        {proofModal && (
          <View style={s.modal}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Proof of Completion</Text>
              <TouchableOpacity onPress={() => setProofModal(null)}>
                <Text style={s.modalClose}>Close</Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ padding: 20 }}>
              {proofModal.submission.notes ? (
                <>
                  <Text style={s.sectionLabel}>Notes from contractor</Text>
                  <Text style={s.notesText}>{proofModal.submission.notes}</Text>
                </>
              ) : null}

              {proofModal.media.length > 0 && (
                <>
                  <Text style={[s.sectionLabel, { marginTop: 20 }]}>Photos</Text>
                  {proofModal.media.map((m, i) => (
                    <View key={i} style={{ marginBottom: 16 }}>
                      <Image
                        source={{ uri: m.file_url }}
                        style={{ width: '100%', height: 220, borderRadius: 8, backgroundColor: '#1a1d27' }}
                        resizeMode="cover"
                      />
                      {m.lat && m.lng && (
                        <TouchableOpacity onPress={() => Linking.openURL(`https://maps.google.com/?q=${m.lat},${m.lng}`)}>
                          <Text style={s.gpsLink}>View GPS location</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  ))}
                </>
              )}

              {proofModal.phase.status === 'submitted' && (
                <TouchableOpacity
                  style={[s.releaseBtn, { marginTop: 10 }, releasing === proofModal.phase.id && s.btnDisabled]}
                  onPress={() => approveAndRelease(proofModal.phase)}
                  disabled={releasing === proofModal.phase.id}
                >
                  {releasing === proofModal.phase.id
                    ? <ActivityIndicator color="#fff" size="small" />
                    : <Text style={s.releaseBtnText}>Approve & Release Funds</Text>
                  }
                </TouchableOpacity>
              )}
            </ScrollView>
          </View>
        )}
      </Modal>
    </ScrollView>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f1117' },
  center: { flex: 1, backgroundColor: '#0f1117', alignItems: 'center', justifyContent: 'center' },
  title: { color: '#e8eaf6', fontSize: 20, fontWeight: '700' },
  phaseCard: { backgroundColor: '#1a1d27', borderRadius: 8, borderWidth: 1, borderColor: '#2a2d3e', overflow: 'hidden' },
  phaseHeader: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  phaseTitle: { color: '#e8eaf6', fontWeight: '600', fontSize: 14 },
  phaseAmount: { color: '#8b8fa8', fontSize: 13, marginTop: 2 },
  status: { fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
  fundNote: { borderTopWidth: 1, borderTopColor: '#2a2d3e', padding: 12 },
  fundNoteText: { color: '#8b8fa8', fontSize: 12 },
  actions: { borderTopWidth: 1, borderTopColor: '#2a2d3e', flexDirection: 'row', gap: 10, padding: 12 },
  viewBtn: { flex: 1, backgroundColor: '#1a1d27', borderWidth: 1, borderColor: '#4f6ef755', borderRadius: 6, padding: 10, alignItems: 'center' },
  viewBtnText: { color: '#4f6ef7', fontWeight: '600', fontSize: 13 },
  releaseBtn: { flex: 1, backgroundColor: '#22c55e', borderRadius: 6, padding: 10, alignItems: 'center' },
  releaseBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  btnDisabled: { opacity: 0.6 },
  doneRow: { borderTopWidth: 1, borderTopColor: '#2a2d3e', padding: 12, alignItems: 'center' },
  doneText: { color: '#22c55e', fontSize: 13, fontWeight: '600' },
  modal: { flex: 1, backgroundColor: '#0f1117' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#2a2d3e' },
  modalTitle: { color: '#e8eaf6', fontSize: 17, fontWeight: '700' },
  modalClose: { color: '#4f6ef7', fontSize: 15 },
  sectionLabel: { color: '#8b8fa8', fontSize: 12, fontWeight: '500', marginBottom: 8 },
  notesText: { color: '#e8eaf6', fontSize: 14, lineHeight: 20, backgroundColor: '#1a1d27', borderRadius: 8, padding: 12, borderWidth: 1, borderColor: '#2a2d3e' },
  gpsLink: { color: '#4f6ef7', fontSize: 13, marginTop: 6 },
})
