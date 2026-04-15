import { useEffect, useState } from 'react'
import { Alert, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View, Modal } from 'react-native'
import { supabase } from '../lib/supabase'

export default function KierownikScreen() {
  const [wnioski, setWnioski] = useState([])
  const [wybrany, setWybrany] = useState(null)
  const [komentarz, setKomentarz] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => { pobierzWnioski() }, [])

  async function pobierzWnioski() {
    const { data } = await supabase
      .from('wnioski')
      .select('*, profile(imie, nazwisko)')
      .order('created_at', { ascending: false })
    setWnioski(data || [])
  }

  async function zaktualizujStatus(status) {
    setLoading(true)
    const { error } = await supabase
      .from('wnioski')
      .update({ status, komentarz_kierownika: komentarz })
      .eq('id', wybrany.id)
    if (error) Alert.alert('Błąd', error.message)
    else {
      setWybrany(null)
      setKomentarz('')
      pobierzWnioski()
    }
    setLoading(false)
  }

  async function wyloguj() {
    await supabase.auth.signOut()
  }

  function kolorStatusu(status) {
    if (status === 'zatwierdzony') return '#22c55e'
    if (status === 'odrzucony') return '#ef4444'
    return '#f59e0b'
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.tytul}>Panel kierownika</Text>
        <TouchableOpacity onPress={wyloguj}>
          <Text style={styles.wyloguj}>Wyloguj</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={wnioski}
        keyExtractor={item => item.id}
        ListEmptyComponent={<Text style={styles.pusto}>Brak wniosków</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.karta} onPress={() => setWybrany(item)}>
            <View style={styles.kartaGora}>
              <Text style={styles.imie}>{item.profile?.imie} {item.profile?.nazwisko}</Text>
              <Text style={[styles.status, { color: kolorStatusu(item.status) }]}>{item.status}</Text>
            </View>
            <Text style={styles.daty}>{item.data_od} → {item.data_do}</Text>
            {item.powod ? <Text style={styles.powod}>{item.powod}</Text> : null}
          </TouchableOpacity>
        )}
      />

      <Modal visible={!!wybrany} animationType="slide" transparent>
        <View style={styles.modalTlo}>
          <View style={styles.modal}>
            <Text style={styles.modalTytul}>
              {wybrany?.profile?.imie} {wybrany?.profile?.nazwisko}
            </Text>
            <Text style={styles.modalDaty}>{wybrany?.data_od} → {wybrany?.data_do}</Text>
            {wybrany?.powod ? <Text style={styles.powod}>Powód: {wybrany.powod}</Text> : null}

            <TextInput
              style={[styles.input, { height: 80 }]}
              placeholder="Komentarz (opcjonalnie)"
              value={komentarz}
              onChangeText={setKomentarz}
              multiline
            />

            <TouchableOpacity
              style={[styles.przycisk, { backgroundColor: '#22c55e' }]}
              onPress={() => zaktualizujStatus('zatwierdzony')}
              disabled={loading}
            >
              <Text style={styles.przyciskTekst}>✓ Zatwierdź</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.przycisk, { backgroundColor: '#ef4444', marginTop: 10 }]}
              onPress={() => zaktualizujStatus('odrzucony')}
              disabled={loading}
            >
              <Text style={styles.przyciskTekst}>✗ Odrzuć</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => { setWybrany(null); setKomentarz('') }}>
              <Text style={styles.anuluj}>Anuluj</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 20, paddingTop: 60 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  tytul: { fontSize: 22, fontWeight: 'bold', color: '#1a1a2e' },
  wyloguj: { color: '#ef4444', fontSize: 14 },
  pusto: { textAlign: 'center', color: '#94a3b8', marginTop: 40 },
  karta: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  kartaGora: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  imie: { fontSize: 15, fontWeight: '600', color: '#1a1a2e' },
  status: { fontSize: 13, fontWeight: '600', textTransform: 'capitalize' },
  daty: { fontSize: 13, color: '#64748b' },
  powod: { fontSize: 13, color: '#94a3b8', marginTop: 4 },
  modalTlo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modal: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24 },
  modalTytul: { fontSize: 20, fontWeight: 'bold', color: '#1a1a2e', marginBottom: 4 },
  modalDaty: { fontSize: 15, color: '#64748b', marginBottom: 16 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 14, marginBottom: 14, fontSize: 16 },
  przycisk: { borderRadius: 10, padding: 16, alignItems: 'center' },
  przyciskTekst: { color: '#fff', fontSize: 16, fontWeight: '600' },
  anuluj: { textAlign: 'center', color: '#94a3b8', marginTop: 16, fontSize: 14 },
})