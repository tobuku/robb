import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView, Image } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import * as Location from 'expo-location'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { supabase } from '../../lib/supabase'

export default function SubmitPhaseScreen() {
  const { phaseId, projectId } = useLocalSearchParams()
  const router = useRouter()
  const [notes, setNotes] = useState('')
  const [media, setMedia] = useState([])
  const [submitting, setSubmitting] = useState(false)

  async function pickMedia() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Allow photo library access to attach proof.')
      return
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      allowsMultipleSelection: true,
      quality: 0.8,
    })
    if (!result.canceled) {
      setMedia(m => [...m, ...result.assets])
    }
  }

  async function takePhoto() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync()
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Allow camera access to take proof photos.')
      return
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.8 })
    if (!result.canceled) {
      setMedia(m => [...m, ...result.assets])
    }
  }

  async function handleSubmit() {
    if (!notes.trim() && media.length === 0) {
      Alert.alert('Add proof', 'Add notes or at least one photo before submitting.')
      return
    }

    setSubmitting(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()

      // Create submission
      const { data: submission, error: subErr } = await supabase
        .from('submissions')
        .insert({ phase_id: phaseId, contractor_id: user.id, notes, status: 'pending' })
        .select()
        .single()

      if (subErr) throw subErr

      // Get location
      let lat = null, lng = null
      try {
        const { status } = await Location.requestForegroundPermissionsAsync()
        if (status === 'granted') {
          const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High })
          lat = loc.coords.latitude
          lng = loc.coords.longitude
        }
      } catch {}

      // Upload media
      for (const asset of media) {
        const fileName = `${submission.id}/${Date.now()}.jpg`
        const response = await fetch(asset.uri)
        const blob = await response.blob()

        const { error: uploadErr } = await supabase.storage
          .from('submission-media')
          .upload(fileName, blob, { contentType: 'image/jpeg' })

        if (!uploadErr) {
          const { data: { publicUrl } } = supabase.storage.from('submission-media').getPublicUrl(fileName)
          await supabase.from('media').insert({
            submission_id: submission.id,
            file_url: publicUrl,
            lat,
            lng,
            captured_at: new Date().toISOString(),
          })
        }
      }

      // Update phase status
      await supabase.from('phases').update({ status: 'submitted' }).eq('id', phaseId)

      Alert.alert('Submitted', 'Your proof has been sent to the investor for review.', [
        { text: 'OK', onPress: () => router.replace(`/project/${projectId}`) }
      ])
    } catch (err) {
      Alert.alert('Error', err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ScrollView style={s.container} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <Text style={s.heading}>Submit Proof</Text>

      <Text style={s.label}>Notes for investor</Text>
      <TextInput
        style={s.textarea}
        multiline
        numberOfLines={5}
        placeholder="Describe completed work, materials used, any issues..."
        placeholderTextColor="#8b8fa8"
        value={notes}
        onChangeText={setNotes}
        textAlignVertical="top"
      />

      <Text style={[s.label, { marginTop: 20 }]}>Photos / Video</Text>
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
        <TouchableOpacity style={s.mediaBtn} onPress={takePhoto}>
          <Text style={s.mediaBtnText}>Take Photo</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.mediaBtn} onPress={pickMedia}>
          <Text style={s.mediaBtnText}>Choose from Library</Text>
        </TouchableOpacity>
      </View>

      {media.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
          {media.map((asset, i) => (
            <Image key={i} source={{ uri: asset.uri }} style={{ width: 80, height: 80, borderRadius: 6 }} />
          ))}
        </View>
      )}

      <TouchableOpacity style={[s.submitBtn, submitting && s.submitBtnDisabled]} onPress={handleSubmit} disabled={submitting}>
        <Text style={s.submitBtnText}>{submitting ? 'Submitting...' : 'Submit to Investor'}</Text>
      </TouchableOpacity>
    </ScrollView>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f1117' },
  heading: { color: '#e8eaf6', fontSize: 20, fontWeight: '700', marginBottom: 20 },
  label: { color: '#8b8fa8', fontSize: 13, fontWeight: '500', marginBottom: 6 },
  textarea: { backgroundColor: '#1a1d27', borderWidth: 1, borderColor: '#2a2d3e', borderRadius: 8, padding: 12, color: '#e8eaf6', fontSize: 14, minHeight: 100 },
  mediaBtn: { flex: 1, backgroundColor: '#1a1d27', borderWidth: 1, borderColor: '#2a2d3e', borderRadius: 8, padding: 12, alignItems: 'center' },
  mediaBtnText: { color: '#4f6ef7', fontWeight: '600', fontSize: 13 },
  submitBtn: { backgroundColor: '#4f6ef7', borderRadius: 8, padding: 16, alignItems: 'center', marginTop: 10 },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
})
