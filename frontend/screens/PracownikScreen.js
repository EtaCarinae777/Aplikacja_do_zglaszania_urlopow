import { useEffect, useState } from 'react'
import { Alert, FlatList, StyleSheet, Text, TouchableOpacity, View, Modal, TextInput } from 'react-native'
import { supabase } from '../lib/supabase'

export default function PracownikScreen() {
  const [wnioski, setWnioski] = useState([])
  const [profil, setProfil] = useState(null)
  const [modalVisible, setModalVisible] = useState(false)
  const [dataOd, setDataOd] = useState('')
  const [dataDo, setDataDo] = useState('')
  const [powod, setPowod] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    pobierzProfil()
    pobierzWnioski()
  }, [])

  async function pobierzProfil() {
    const { data: { user } } = await supabase.auth.getUser()
    const { data } = await supabase.from('profile').select('*').eq('id', user.id).single()
    setProfil(data)
  }

  async function pobierzWnioski() {
    const { data: { user } } = await supabase.auth.getUser()
    const { data } = await supabase
      .from('wnioski')
      .select('*')
      .eq('pracownik_id', user.id)
      .order('created_at', { ascending: false })
    setWnioski(data || [])
  }

  async function złozWniosek() {
    if (!dataOd || !dataDo) { Alert.alert('Błąd', 'Wypełnij daty'); return }
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from('wnioski').insert({
      pracownik_id: user.id,
      data_od: dataOd,
      data_do: dataDo,
      powod,
    })
    if (error) Alert.alert('Błąd', error.message)
    else {
      setModalVisible(false)
      setDataOd(''); setDataDo(''); setPowod('')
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
        <Text style={styles.powitanie}>Cześć, {profil?.imie} 👋</Text>
        <TouchableOpacity onPress={wyloguj}>
          <Text style={styles.wyloguj}>Wyloguj</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.przycisk} onPress={() => setModalVisible(true)}>
        <Text style={styles.przyciskTekst}>+ Nowy wniosek urlopowy</Text>
      </TouchableOpacity>

      <Text style={styles.sekcja}>Moje wnioski</Text>

      <FlatList
        data={wnioski}
        keyExtractor={item => item.id}
        ListEmptyComponent={<Text style={styles.pusto}>Brak wniosków</Text>}
        renderItem={({ item }) => (
          <View style={styles.karta}>
            <View style={styles.kartaGora}>
              <Text style={styles.daty}>{item.data_od} → {item.data_do}</Text>
              <Text style={[styles.status, { color: kolorStatusu(item.status) }]}>
                {item.status}
              </Text>
            </View>
            {item.powod ? <Text style={styles.powod}>{item.powod}</Text> : null}
            {item.komentarz_kierownika ? (
              <Text style={styles.komentarz}>💬 {item.komentarz_kierownika}</Text>
            ) : null}
          </View>
        )}
      />

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalTlo}>
          <View style={styles.modal}>
            <Text style={styles.modalTytul}>Nowy wniosek</Text>
            <TextInput
              style={styles.input}
              placeholder="Data od (RRRR-MM-DD)"
              value={dataOd}
              onChangeText={setDataOd}
            />
            <TextInput
              style={styles.input}
              placeholder="Data do (RRRR-MM-DD)"
              value={dataDo}
              onChangeText={setDataDo}
            />
            <TextInput
              style={[styles.input, { height: 80 }]}
              placeholder="Powód (opcjonalnie)"
              value={powod}
              onChangeText={setPowod}
              multiline
            />
            <TouchableOpacity style={styles.przycisk} onPress={złozWniosek} disabled={loading}>
              <Text style={styles.przyciskTekst}>{loading ? 'Wysyłanie...' : 'Złóż wniosek'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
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
  powitanie: { fontSize: 22, fontWeight: 'bold', color: '#1a1a2e' },
  wyloguj: { color: '#ef4444', fontSize: 14 },
  przycisk: { backgroundColor: '#4f46e5', borderRadius: 10, padding: 16, alignItems: 'center', marginBottom: 20 },
  przyciskTekst: { color: '#fff', fontSize: 16, fontWeight: '600' },
  sekcja: { fontSize: 16, fontWeight: '600', color: '#64748b', marginBottom: 12 },
  pusto: { textAlign: 'center', color: '#94a3b8', marginTop: 40 },
  karta: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  kartaGora: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  daty: { fontSize: 15, fontWeight: '600', color: '#1a1a2e' },
  status: { fontSize: 13, fontWeight: '600', textTransform: 'capitalize' },
  powod: { fontSize: 13, color: '#64748b' },
  komentarz: { fontSize: 13, color: '#4f46e5', marginTop: 6 },
  modalTlo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modal: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24 },
  modalTytul: { fontSize: 20, fontWeight: 'bold', marginBottom: 20, color: '#1a1a2e' },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 14, marginBottom: 14, fontSize: 16 },
  anuluj: { textAlign: 'center', color: '#94a3b8', marginTop: 12, fontSize: 14 },
})