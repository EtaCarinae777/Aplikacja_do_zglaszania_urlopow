import { useEffect, useState } from 'react'
import {
  Alert, FlatList, Modal, StyleSheet,
  Text, TextInput, TouchableOpacity, View
} from 'react-native'
import { supabase } from '../lib/supabase'

export default function KierownikScreen() {
  const [wnioski, setWnioski] = useState([])
  const [wybrany, setWybrany] = useState(null)
  const [komentarz, setKomentarz] = useState('')
  const [loading, setLoading] = useState(false)
  const [profil, setProfil] = useState(null)

  useEffect(() => {
    pobierzProfil()
    pobierzWnioski()
  }, [])

  async function pobierzProfil() {
    const { data: { user } } = await supabase.auth.getUser()
    const { data } = await supabase
      .from('profile').select('*').eq('id', user.id).single()
    setProfil(data)
  }

  async function pobierzWnioski() {
    const { data } = await supabase
      .from('wnioski')
      .select('*, profile(imie, nazwisko, dni_urlopowe, dni_wykorzystane)')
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

  function kolorStatusu(status) {
    if (status === 'zatwierdzony') return '#22c55e'
    if (status === 'odrzucony') return '#ef4444'
    return '#f59e0b'
  }

  function obliczDni(od, doo) {
    if (!od || !doo) return 0
    return Math.floor((new Date(doo) - new Date(od)) / (1000 * 60 * 60 * 24)) + 1
  }

  const oczekujace = wnioski.filter(w => w.status === 'oczekujacy').length

  return (
    <View style={s.container}>
      <View style={s.header}>
        <View>
          <Text style={s.tytul}>Panel kierownika</Text>
          <Text style={s.podtytul}>Cześć, {profil?.imie}</Text>
        </View>
        <TouchableOpacity onPress={() => supabase.auth.signOut()}>
          <Text style={s.wyloguj}>Wyloguj</Text>
        </TouchableOpacity>
      </View>

      {oczekujace > 0 && (
        <View style={s.badge}>
          <Text style={s.badgeTekst}>
            {oczekujace} wniosek{oczekujace > 1 ? 'ów' : ''} czeka na decyzję
          </Text>
        </View>
      )}

      <FlatList
        data={wnioski}
        keyExtractor={item => item.id}
        ListEmptyComponent={<Text style={s.pusto}>Brak wniosków</Text>}
        renderItem={({ item }) => {
          const saldo = (item.profile?.dni_urlopowe ?? 0) - (item.profile?.dni_wykorzystane ?? 0)
          return (
            <TouchableOpacity style={s.karta} onPress={() => setWybrany(item)}>
              <View style={s.kartaGora}>
                <Text style={s.imie}>
                  {item.profile?.imie} {item.profile?.nazwisko}
                </Text>
                <Text style={[s.status, { color: kolorStatusu(item.status) }]}>
                  {item.status}
                </Text>
              </View>
              <Text style={s.daty}>{item.data_od} → {item.data_do}
                <Text style={s.dni}> ({obliczDni(item.data_od, item.data_do)} dni)</Text>
              </Text>
              <Text style={s.saldo}>Saldo pracownika: {saldo} dni dostępnych</Text>
              {item.powod ? <Text style={s.powod}>{item.powod}</Text> : null}
            </TouchableOpacity>
          )
        }}
      />

      <Modal visible={!!wybrany} animationType="slide" transparent>
        <View style={s.modalTlo}>
          <View style={s.modal}>
            <Text style={s.modalTytul}>
              {wybrany?.profile?.imie} {wybrany?.profile?.nazwisko}
            </Text>
            <Text style={s.modalDaty}>
              {wybrany?.data_od} → {wybrany?.data_do}
              {'  '}({obliczDni(wybrany?.data_od, wybrany?.data_do)} dni)
            </Text>
            {wybrany?.powod
              ? <Text style={s.powod}>Powód: {wybrany.powod}</Text>
              : null}

            <TextInput
              style={[s.input, { height: 80 }]}
              placeholder="Komentarz (opcjonalnie)"
              value={komentarz}
              onChangeText={setKomentarz}
              multiline
            />

            {wybrany?.status === 'oczekujacy' && (
              <>
                <TouchableOpacity
                  style={[s.przycisk, { backgroundColor: '#22c55e' }]}
                  onPress={() => zaktualizujStatus('zatwierdzony')}
                  disabled={loading}>
                  <Text style={s.przyciskTekst}>✓ Zatwierdź</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[s.przycisk, { backgroundColor: '#ef4444', marginTop: 10 }]}
                  onPress={() => zaktualizujStatus('odrzucony')}
                  disabled={loading}>
                  <Text style={s.przyciskTekst}>✗ Odrzuć</Text>
                </TouchableOpacity>
              </>
            )}

            {wybrany?.status !== 'oczekujacy' && (
              <View style={s.juzDecyzja}>
                <Text style={{ color: '#64748b', textAlign: 'center' }}>
                  Wniosek już rozpatrzony — status: {wybrany?.status}
                </Text>
              </View>
            )}

            <TouchableOpacity onPress={() => { setWybrany(null); setKomentarz('') }}>
              <Text style={s.anuluj}>Zamknij</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 20, paddingTop: 60 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  tytul: { fontSize: 22, fontWeight: 'bold', color: '#1a1a2e' },
  podtytul: { fontSize: 13, color: '#94a3b8', marginTop: 2 },
  wyloguj: { color: '#ef4444', fontSize: 14 },
  badge: { backgroundColor: '#fef3c7', borderRadius: 8, padding: 10, marginBottom: 14 },
  badgeTekst: { color: '#92400e', fontSize: 13, fontWeight: '600', textAlign: 'center' },
  pusto: { textAlign: 'center', color: '#94a3b8', marginTop: 40 },
  karta: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 10, elevation: 2 },
  kartaGora: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  imie: { fontSize: 15, fontWeight: '600', color: '#1a1a2e' },
  status: { fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
  daty: { fontSize: 13, color: '#475569' },
  dni: { color: '#94a3b8' },
  saldo: { fontSize: 12, color: '#94a3b8', marginTop: 2 },
  powod: { fontSize: 13, color: '#94a3b8', marginTop: 4 },
  modalTlo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modal: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24 },
  modalTytul: { fontSize: 20, fontWeight: 'bold', color: '#1a1a2e', marginBottom: 4 },
  modalDaty: { fontSize: 14, color: '#64748b', marginBottom: 12 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 14, marginBottom: 14, fontSize: 16 },
  przycisk: { borderRadius: 10, padding: 16, alignItems: 'center' },
  przyciskTekst: { color: '#fff', fontSize: 16, fontWeight: '600' },
  juzDecyzja: { backgroundColor: '#f1f5f9', borderRadius: 8, padding: 12, marginBottom: 8 },
  anuluj: { textAlign: 'center', color: '#94a3b8', marginTop: 16, fontSize: 14 },
})