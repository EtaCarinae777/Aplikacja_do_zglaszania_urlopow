import { useState } from 'react'
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { supabase } from '../lib/supabase'

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('')
  const [haslo, setHaslo] = useState('')
  const [loading, setLoading] = useState(false)

  async function zaloguj() {
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password: haslo })
    if (error) Alert.alert('Błąd logowania', error.message)
    setLoading(false)
  }

  return (
    <View style={styles.container}>
      <Text style={styles.tytul}>System urlopowy</Text>

      <TextInput
        style={styles.input}
        placeholder="E-mail"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />
      <TextInput
        style={styles.input}
        placeholder="Hasło"
        value={haslo}
        onChangeText={setHaslo}
        secureTextEntry
      />

      <TouchableOpacity style={styles.przycisk} onPress={zaloguj} disabled={loading}>
        <Text style={styles.przyciskTekst}>{loading ? 'Logowanie...' : 'Zaloguj się'}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('Register')}>
        <Text style={styles.link}>Nie masz konta? Zarejestruj się</Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#fff' },
  tytul: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', marginBottom: 32, color: '#1a1a2e' },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 14, marginBottom: 14, fontSize: 16 },
  przycisk: { backgroundColor: '#4f46e5', borderRadius: 10, padding: 16, alignItems: 'center', marginBottom: 16 },
  przyciskTekst: { color: '#fff', fontSize: 16, fontWeight: '600' },
  link: { textAlign: 'center', color: '#4f46e5', fontSize: 14 },
})