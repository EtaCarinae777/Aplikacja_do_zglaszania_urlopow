import { useEffect, useState } from 'react'
import {
  Alert, FlatList, Modal, StyleSheet,
  Text, TextInput, TouchableOpacity, View
} from 'react-native'
import { supabase } from '../lib/supabase'

export default function HRScreen() {
  const [pracownicy, setPracownicy] = useState([])
  const [wybrany, setWybrany] = useState(null)
  const [noweDni, setNoweDni] = useState('')
  const [nowaRola, setNowaRola] = useState('')
  const [loading, setLoading] = useState(false)
  const [profil, setProfil] = useState(null)

  useEffect(() => {
    pobierzProfil()
    pobierzPracownikow()
  }, [])

  async function pobierzProfil() {
    const { data: { user } } = await supabase.auth.getUser()
    const { data } = await supabase
      .from('profile').select('*').eq('id', user.id).single()
    setProfil(data)
  }

  async function pobierzPracownikow() {
    const { data } = await supabase
      .from('profile')
      .select('*')
      .order('nazwisko', { ascending: true })
    setPracownicy(data || [])
  }

  async function zapiszZmiany() {
    if (!wybrany) return
    setLoading(true)
    const update = {}
    if (noweDni !== '') update.dni_urlopowe = parseInt(noweDni)
    if (nowaRola !== '') update.rola = nowaRola

    const { error } = await supabase
      .from('profile')
      .update(update)
      .eq('id', wybrany.id)

    if (error) Alert.alert('Błąd', error.message)
    else {
      Alert.alert('Zapisano', 'Zmiany zostały zapisane')
      setWybrany(null)
      setNoweDni('')
      setNowaRola('')
      pobierzPracownikow()
    }
    setLoading(false)
  }

  function kolorRoli(rola) {
    if (rola === 'kierownik') return '#4f46e5'
    if (rola === 'hr') return '#0891b2'
    return '#64748b'
  }

  const inicjaly = (imie, nazwisko) =>
    `${imie?.[0] ?? ''}${nazwisko?.[0] ?? ''}`.toUpperCase()

  return (
    <View style={s.container}>
      <View style={s.header}>
        <View>
          <Text style={s.tytul}>Panel HR</Text>
          <Text style={s.podtytul}>Cześć, {profil?.imie}</Text>
        </View>
        <TouchableOpacity onPress={() => supabase.auth.signOut()}>
          <Text style={s.wyloguj}>Wyloguj</Text>
        </TouchableOpacity>
      </View>

      <Text style={s.sekcja}>Pracownicy ({pracownicy.length})</Text>

      <FlatList
        data={pracownicy}
        keyExtractor={item => item.id}
        renderItem={({ item }) => {
          const dostepne = item.dni_urlopowe - item.dni_wykorzystane
          return (
            <TouchableOpacity style={s.karta} onPress={() => {
              setWybrany(item)
              setNoweDni(String(item.dni_urlopowe))
              setNowaRola(item.rola)
            }}>
              <View style={s.kartaGora}>
                <View style={s.avatar}>
                  <Text style={s.avatarTekst}>
                    {inicjaly(item.imie, item.nazwisko)}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.imie}>{item.imie} {item.nazwisko}</Text>
                  <Text style={s.email}>{item.email}</Text>
                </View>
                <View style={[s.rolaBadge, { backgroundColor: kolorRoli(item.rola) + '20' }]}>
                  <Text style={[s.rolaTekst, { color: kolorRoli(item.rola) }]}>
                    {item.rola}
                  </Text>
                </View>
              </View>
              <View style={s.saldoRow}>
                <Text style={s.saldoTekst}>
                  Urlop: {item.dni_wykorzystane}/{item.dni_urlopowe} dni
                </Text>
                <Text style={[s.saldoDostepne, {
                  color: dostepne > 5 ? '#22c55e' : dostepne > 0 ? '#f59e0b' : '#ef4444'
                }]}>
                  {dostepne} dostępnych
                </Text>
              </View>
            </TouchableOpacity>
          )
        }}
      />

      <Modal visible={!!wybrany} animationType="slide" transparent>
        <View style={s.modalTlo}>
          <View style={s.modal}>
            <Text style={s.modalTytul}>
              {wybrany?.imie} {wybrany?.nazwisko}
            </Text>
            <Text style={s.modalEmail}>{wybrany?.email}</Text>

            <Text style={s.labelInput}>Dni urlopowe</Text>
            <TextInput
              style={s.input}
              value={noweDni}
              onChangeText={setNoweDni}
              keyboardType="numeric"
              placeholder="Liczba dni"
            />

            <Text style={s.labelInput}>Rola</Text>
            <View style={s.roleRow}>
              {['pracownik', 'kierownik', 'hr'].map(r => (
                <TouchableOpacity
                  key={r}
                  style={[s.roleBtn, nowaRola === r && s.roleBtnActive]}
                  onPress={() => setNowaRola(r)}>
                  <Text style={[s.roleBtnTekst, nowaRola === r && s.roleBtnTekstActive]}>
                    {r}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={[s.przycisk, { marginTop: 16 }]}
              onPress={zapiszZmiany}
              disabled={loading}>
              <Text style={s.przyciskTekst}>
                {loading ? 'Zapisywanie...' : 'Zapisz zmiany'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => {
              setWybrany(null); setNoweDni(''); setNowaRola('')
            }}>
              <Text style={s.anuluj}>Anuluj</Text>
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
  sekcja: { fontSize: 14, fontWeight: '600', color: '#64748b', marginBottom: 10 },
  karta: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, elevation: 2 },
  kartaGora: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#e0e7ff', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  avatarTekst: { fontSize: 14, fontWeight: '700', color: '#4f46e5' },
  imie: { fontSize: 15, fontWeight: '600', color: '#1a1a2e' },
  email: { fontSize: 12, color: '#94a3b8' },
  rolaBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  rolaTekst: { fontSize: 11, fontWeight: '600', textTransform: 'capitalize' },
  saldoRow: { flexDirection: 'row', justifyContent: 'space-between' },
  saldoTekst: { fontSize: 12, color: '#64748b' },
  saldoDostepne: { fontSize: 12, fontWeight: '600' },
  modalTlo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modal: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24 },
  modalTytul: { fontSize: 20, fontWeight: 'bold', color: '#1a1a2e', marginBottom: 2 },
  modalEmail: { fontSize: 13, color: '#94a3b8', marginBottom: 20 },
  labelInput: { fontSize: 13, fontWeight: '600', color: '#475569', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 14, marginBottom: 16, fontSize: 16 },
  roleRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  roleBtn: { flex: 1, borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 10, alignItems: 'center' },
  roleBtnActive: { borderColor: '#4f46e5', backgroundColor: '#eef2ff' },
  roleBtnTekst: { fontSize: 13, color: '#64748b', textTransform: 'capitalize' },
  roleBtnTekstActive: { color: '#4f46e5', fontWeight: '600' },
  przycisk: { backgroundColor: '#4f46e5', borderRadius: 10, padding: 16, alignItems: 'center' },
  przyciskTekst: { color: '#fff', fontSize: 16, fontWeight: '600' },
  anuluj: { textAlign: 'center', color: '#94a3b8', marginTop: 16, fontSize: 14 },
})