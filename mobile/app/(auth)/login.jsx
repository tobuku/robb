import { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform,
  ScrollView, ActivityIndicator,
} from 'react-native'
import { supabase } from '../../lib/supabase'

export default function LoginScreen() {
  const [mode, setMode] = useState('login') // 'login' | 'register' | 'forgot'
  const [role, setRole] = useState('investor')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [done, setDone] = useState(false)

  async function handleSubmit() {
    setError(null)
    if (!email.trim()) { setError('Email is required.'); return }
    if (mode !== 'forgot' && !password) { setError('Password is required.'); return }

    setLoading(true)
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(), password,
        })
        if (error) setError(error.message)

      } else if (mode === 'register') {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { role } },
        })
        if (error) setError(error.message)
        else setDone(true)

      } else if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim())
        if (error) setError(error.message)
        else setDone(true)
      }
    } catch (err) {
      setError(err?.message ?? 'Network error — check your connection.')
    } finally {
      setLoading(false)
    }
  }

  if (done) {
    return (
      <View style={s.center}>
        <Text style={s.logo}>ROBB</Text>
        <Text style={s.doneText}>
          {mode === 'forgot'
            ? `Reset link sent to ${email}`
            : `Confirmation sent to ${email}`}
        </Text>
        <Text style={s.doneHint}>Check your inbox and follow the link.</Text>
        <TouchableOpacity onPress={() => { setMode('login'); setDone(false); setError(null) }}>
          <Text style={s.link}>Back to sign in</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#0d1117' }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">

        <Text style={s.logo}>ROBB</Text>
        <Text style={s.sub}>Construction Escrow</Text>

        {/* Mode tabs */}
        <View style={s.tabs}>
          {['login', 'register'].map(m => (
            <TouchableOpacity
              key={m}
              style={[s.tab, mode === m && s.tabActive]}
              onPress={() => { setMode(m); setError(null) }}
            >
              <Text style={[s.tabText, mode === m && s.tabTextActive]}>
                {m === 'login' ? 'Sign In' : 'Sign Up'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Role picker — register only */}
        {mode === 'register' && (
          <View style={s.roleRow}>
            {['investor', 'contractor'].map(r => (
              <TouchableOpacity
                key={r}
                style={[s.roleBtn, role === r && s.roleBtnActive]}
                onPress={() => setRole(r)}
              >
                <Text style={[s.roleBtnText, role === r && s.roleBtnTextActive]}>
                  {r === 'investor' ? 'Investor / Owner' : 'Contractor'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Forgot password header */}
        {mode === 'forgot' && (
          <Text style={s.hint}>Enter your email and we'll send a reset link.</Text>
        )}

        {/* Email */}
        <Text style={s.label}>Email</Text>
        <TextInput
          style={s.input}
          placeholder="you@example.com"
          placeholderTextColor="#4a5268"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
        />

        {/* Password */}
        {mode !== 'forgot' && (
          <>
            <Text style={s.label}>Password</Text>
            <TextInput
              style={s.input}
              placeholder={mode === 'register' ? 'Min. 8 characters' : 'Password'}
              placeholderTextColor="#4a5268"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              textContentType={mode === 'register' ? 'newPassword' : 'password'}
            />
          </>
        )}

        {/* Error */}
        {error && (
          <View style={s.errorBox}>
            <Text style={s.errorText}>{error}</Text>
          </View>
        )}

        {/* Submit */}
        {loading ? (
          <ActivityIndicator color="#c9a84c" style={{ marginTop: 24 }} />
        ) : (
          <TouchableOpacity style={s.btn} onPress={handleSubmit} activeOpacity={0.8}>
            <Text style={s.btnText}>
              {mode === 'login' ? 'Sign In' : mode === 'register' ? 'Create Account' : 'Send Reset Link'}
            </Text>
          </TouchableOpacity>
        )}

        {/* Forgot password link */}
        {mode === 'login' && (
          <TouchableOpacity style={s.linkRow} onPress={() => { setMode('forgot'); setError(null) }}>
            <Text style={s.link}>Forgot password?</Text>
          </TouchableOpacity>
        )}
        {mode === 'forgot' && (
          <TouchableOpacity style={s.linkRow} onPress={() => { setMode('login'); setError(null) }}>
            <Text style={s.link}>Back to sign in</Text>
          </TouchableOpacity>
        )}

      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 28, paddingBottom: 60 },
  center: { flex: 1, backgroundColor: '#0d1117', justifyContent: 'center', alignItems: 'center', padding: 28 },
  logo: { fontSize: 26, fontWeight: '900', color: '#c9a84c', textAlign: 'center', letterSpacing: 6, marginBottom: 6 },
  sub: { fontSize: 10, color: '#4a5268', textAlign: 'center', letterSpacing: 3, textTransform: 'uppercase', marginBottom: 36 },
  tabs: { flexDirection: 'row', backgroundColor: '#111827', borderRadius: 8, marginBottom: 24, padding: 3 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 6, alignItems: 'center' },
  tabActive: { backgroundColor: '#1c2333' },
  tabText: { fontSize: 13, fontWeight: '600', color: '#4a5268' },
  tabTextActive: { color: '#e1e7f5' },
  roleRow: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  roleBtn: { flex: 1, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#2a3452', alignItems: 'center' },
  roleBtnActive: { borderColor: '#c9a84c', backgroundColor: 'rgba(201,168,76,0.1)' },
  roleBtnText: { fontSize: 13, fontWeight: '600', color: '#4a5268' },
  roleBtnTextActive: { color: '#c9a84c' },
  hint: { color: '#7a8aab', fontSize: 13, marginBottom: 16, lineHeight: 20 },
  label: { fontSize: 11, fontWeight: '700', color: '#7a8aab', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6, marginTop: 14 },
  input: { backgroundColor: '#111827', borderWidth: 1, borderColor: '#2a3452', borderRadius: 8, padding: 14, color: '#e1e7f5', fontSize: 15 },
  errorBox: { marginTop: 14, backgroundColor: 'rgba(224,82,82,0.1)', borderWidth: 1, borderColor: 'rgba(224,82,82,0.3)', borderRadius: 8, padding: 12 },
  errorText: { color: '#e05252', fontSize: 13, lineHeight: 18 },
  btn: { backgroundColor: '#c9a84c', borderRadius: 8, padding: 16, alignItems: 'center', marginTop: 24 },
  btnText: { color: '#0d1117', fontWeight: '700', fontSize: 15, letterSpacing: 0.5 },
  linkRow: { alignItems: 'center', marginTop: 20 },
  link: { color: '#c9a84c', fontSize: 13, fontWeight: '600' },
  doneText: { color: '#e1e7f5', fontSize: 15, fontWeight: '700', textAlign: 'center', marginBottom: 8, marginTop: 24 },
  doneHint: { color: '#7a8aab', fontSize: 13, textAlign: 'center', marginBottom: 24 },
})
