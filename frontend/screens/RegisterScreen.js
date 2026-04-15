import { useState } from 'react'
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { supabase } from '../lib/supabase'

export default function RegisterScreen({ navigation }) {
  const [imie, setImie] = useState('')
  const [nazwisko, setNazwisko] = useState('')
  const [email, setEmail] = useState('')
  const [haslo, setHaslo] = useState('')
  const [loading, setLoading] = useState(false)

  async function zarejestruj() {
    setLoading(true)
    const { data, error } = await supabase.auth.signUp({ email, password: haslo })

    if (error) { Alert.alert('Błąd rejestracji', error.message); setLoading(false); return }

    // Utwórz profil w tabeli profile
    const { error: profilError } = await supabase.from('profile').insert({
      id: data.user.id,
      imie,
      nazwisko,
      email,
      rola: 'pracownik',
    })

    if (profilError) Alert.alert('Błąd profilu', profilError.message)
    setLoading(false)
  }

  return (
    <View style={styles.container}>
      <Text style={styles.tytul}>Rejestracja</Text>

      <TextInput style={styles.input} placeholder="Imię" value={imie} onChangeText={setImie} />
      <TextInput style={styles.input} placeholder="Nazwisko" value={nazwisko} onChangeText={setNazwisko} />
      <TextInput style={styles.input} placeholder="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <TextInput style={styles.input} placeholder="Hasło" value={haslo} onChangeText={setHaslo} secureTextEntry />

      <TouchableOpacity style={styles.przycisk} onPress={zarejestruj} disabled={loading}>
        <Text style={styles.przyciskTekst}>{loading ? 'Rejestrowanie...' : 'Zarejestruj się'}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('Login')}>
        <Text style={styles.link}>Masz już konto? Zaloguj się</Text>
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