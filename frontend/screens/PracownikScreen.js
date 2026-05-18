import { useEffect, useState } from 'react'
import {
  Alert, FlatList, Modal, StyleSheet,
  Text, TextInput, TouchableOpacity, View
} from 'react-native'
import DateTimePickerModal from 'react-native-modal-datetime-picker'
import { supabase } from '../lib/supabase'

export default function PracownikScreen() {
  const [wnioski, setWnioski] = useState([])
  const [profil, setProfil] = useState(null)
  const [modalVisible, setModalVisible] = useState(false)
  const [dataOd, setDataOd] = useState(null)
  const [dataDo, setDataDo] = useState(null)
  const [powod, setPowod] = useState('')
  const [loading, setLoading] = useState(false)
  const [pokazPickerOd, setPokazPickerOd] = useState(false)
  const [pokazPickerDo, setPokazPickerDo] = useState(false)

  const [edytowany, setEdytowany] = useState(null)
  const [modalEdycjaVisible, setModalEdycjaVisible] = useState(false)
  const [pokazPickerOdEdycja, setPokazPickerOdEdycja] = useState(false)
  const [pokazPickerDoEdycja, setPokazPickerDoEdycja] = useState(false)
  const [dataOdEdycja, setDataOdEdycja] = useState(null)
  const [dataDoEdycja, setDataDoEdycja] = useState(null)
  const [powodEdycja, setPowodEdycja] = useState('')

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
    const { data: { user } } = await supabase.auth.getUser()
    const { data } = await supabase
      .from('wnioski').select('*')
      .eq('pracownik_id', user.id)
      .order('created_at', { ascending: false })
    setWnioski(data || [])
  }

  function formatDate(date) {
    if (!date) return null
    const d = new Date(date)
    return d.toISOString().split('T')[0]
  }

  function formatDatePL(date) {
    if (!date) return null
    const d = new Date(date)
    return `${d.getDate().toString().padStart(2, '0')}.${(d.getMonth() + 1).toString().padStart(2, '0')}.${d.getFullYear()}`
  }

  function obliczDni(od, doo) {
    if (!od || !doo) return 0
    const start = new Date(od)
    const end = new Date(doo)
    if (isNaN(start) || isNaN(end) || end < start) return 0
    return Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1
  }

  const dniDostepne = profil
    ? profil.dni_urlopowe - profil.dni_wykorzystane
    : 0
  const dniWybrane = obliczDni(dataOd, dataDo)
  const dniPozostane = dniDostepne - dniWybrane

  async function zlozWniosek() {
    if (!dataOd || !dataDo) {
      Alert.alert('Błąd', 'Wybierz obie daty')
      return
    }
    if (dniWybrane <= 0) {
      Alert.alert('Błąd', 'Data do musi być późniejsza niż data od')
      return
    }
    if (dniWybrane > dniDostepne) {
      Alert.alert('Błąd', `Nie masz wystarczająco dni. Dostępne: ${dniDostepne}`)
      return
    }
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from('wnioski').insert({
      pracownik_id: user.id,
      data_od: formatDate(dataOd),
      data_do: formatDate(dataDo),
      powod,
    })
    if (error) Alert.alert('Błąd', error.message)
    else {
      setModalVisible(false)
      setDataOd(null); setDataDo(null); setPowod('')
      pobierzWnioski()
    }
    setLoading(false)
  }

  async function usunWniosek(id) {
    Alert.alert(
      'Usuń wniosek',
      'Czy na pewno chcesz usunąć ten wniosek?',
      [
        { text: 'Anuluj', style: 'cancel' },
        {
          text: 'Usuń',
          style: 'destructive',
          onPress: async () => {
            const { error } = await supabase
              .from('wnioski').delete().eq('id', id)
            if (error) Alert.alert('Błąd', error.message)
            else pobierzWnioski()
          }
        }
      ]
    )
  }

  async function zapiszEdycje() {
    if (!dataOdEdycja || !dataDoEdycja) {
      Alert.alert('Błąd', 'Wybierz obie daty')
      return
    }
    const dni = obliczDni(dataOdEdycja, dataDoEdycja)
    if (dni <= 0) {
      Alert.alert('Błąd', 'Data do musi być późniejsza niż data od')
      return
    }
    if (dni > dniDostepne) {
      Alert.alert('Błąd', `Nie masz wystarczająco dni. Dostępne: ${dniDostepne}`)
      return
    }
    setLoading(true)
    const { error } = await supabase
      .from('wnioski')
      .update({
        data_od: formatDate(dataOdEdycja),
        data_do: formatDate(dataDoEdycja),
        powod: powodEdycja,
      })
      .eq('id', edytowany.id)

    if (error) Alert.alert('Błąd', error.message)
    else {
      setModalEdycjaVisible(false)
      setEdytowany(null)
      pobierzWnioski()
    }
    setLoading(false)
  }

  function kolorStatusu(status) {
    if (status === 'zatwierdzony') return '#22c55e'
    if (status === 'odrzucony') return '#ef4444'
    return '#f59e0b'
  }

  const dzisiaj = new Date()

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.powitanie}>Cześć, {profil?.imie} 👋</Text>
        <TouchableOpacity onPress={() => supabase.auth.signOut()}>
          <Text style={s.wyloguj}>Wyloguj</Text>
        </TouchableOpacity>
      </View>

      <View style={s.saldoKarta}>
        <View style={s.saldoItem}>
          <Text style={s.saldoLiczba}>{profil?.dni_urlopowe ?? 0}</Text>
          <Text style={s.saldoLabel}>przyznane</Text>
        </View>
        <View style={s.saldoDivider} />
        <View style={s.saldoItem}>
          <Text style={s.saldoLiczba}>{profil?.dni_wykorzystane ?? 0}</Text>
          <Text style={s.saldoLabel}>wykorzystane</Text>
        </View>
        <View style={s.saldoDivider} />
        <View style={s.saldoItem}>
          <Text style={[s.saldoLiczba, { color: dniDostepne > 0 ? '#22c55e' : '#ef4444' }]}>
            {dniDostepne}
          </Text>
          <Text style={s.saldoLabel}>dostępne</Text>
        </View>
      </View>

      <TouchableOpacity style={s.przycisk} onPress={() => setModalVisible(true)}>
        <Text style={s.przyciskTekst}>+ Nowy wniosek urlopowy</Text>
      </TouchableOpacity>

      <Text style={s.sekcja}>Moje wnioski</Text>

      <FlatList
        data={wnioski}
        keyExtractor={item => item.id}
        ListEmptyComponent={<Text style={s.pusto}>Brak wniosków</Text>}
        renderItem={({ item }) => (
          <View style={s.karta}>
            <View style={s.kartaGora}>
              <Text style={s.daty}>{item.data_od} → {item.data_do}</Text>
              <Text style={[s.status, { color: kolorStatusu(item.status) }]}>
                {item.status}
              </Text>
            </View>
            {item.powod ? <Text style={s.powod}>{item.powod}</Text> : null}
            {item.komentarz_kierownika
              ? <Text style={s.komentarz}>💬 {item.komentarz_kierownika}</Text>
              : null}

            {item.status === 'oczekujacy' && (
              <View style={s.akcjeRow}>
                <TouchableOpacity
                  style={s.btnEdytuj}
                  onPress={() => {
                    setEdytowany(item)
                    setDataOdEdycja(new Date(item.data_od))
                    setDataDoEdycja(new Date(item.data_do))
                    setPowodEdycja(item.powod || '')
                    setModalEdycjaVisible(true)
                  }}>
                  <Text style={s.btnEdytujTekst}>✏️ Edytuj</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={s.btnUsun}
                  onPress={() => usunWniosek(item.id)}>
                  <Text style={s.btnUsunTekst}>🗑️ Usuń</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      />

      {/* Modal składania wniosku */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={s.modalTlo}>
          <View style={s.modal}>
            <Text style={s.modalTytul}>Nowy wniosek</Text>

            <Text style={s.labelInput}>Data od</Text>
            <TouchableOpacity
              style={s.dataPicker}
              onPress={() => setPokazPickerOd(true)}>
              <Text style={dataOd ? s.dataPickerTekst : s.dataPickerPlaceholder}>
                {dataOd ? formatDatePL(dataOd) : 'Wybierz datę początkową'}
              </Text>
              <Text>📅</Text>
            </TouchableOpacity>

            <DateTimePickerModal
              isVisible={pokazPickerOd}
              mode="date"
              minimumDate={dzisiaj}
              onConfirm={(date) => {
                setPokazPickerOd(false)
                setDataOd(date)
                if (dataDo && date > dataDo) setDataDo(null)
              }}
              onCancel={() => setPokazPickerOd(false)}
            />

            <Text style={s.labelInput}>Data do</Text>
            <TouchableOpacity
              style={s.dataPicker}
              onPress={() => setPokazPickerDo(true)}>
              <Text style={dataDo ? s.dataPickerTekst : s.dataPickerPlaceholder}>
                {dataDo ? formatDatePL(dataDo) : 'Wybierz datę końcową'}
              </Text>
              <Text>📅</Text>
            </TouchableOpacity>

            <DateTimePickerModal
              isVisible={pokazPickerDo}
              mode="date"
              minimumDate={dataOd || dzisiaj}
              onConfirm={(date) => {
                setPokazPickerDo(false)
                setDataDo(date)
              }}
              onCancel={() => setPokazPickerDo(false)}
            />

            {dniWybrane > 0 && (
              <View style={s.licznikBox}>
                <Text style={s.licznikTekst}>
                  Wybranych dni: <Text style={{ fontWeight: '700' }}>{dniWybrane}</Text>
                </Text>
                <Text style={[s.licznikTekst, {
                  color: dniPozostane >= 0 ? '#22c55e' : '#ef4444'
                }]}>
                  Pozostanie: <Text style={{ fontWeight: '700' }}>{dniPozostane}</Text>
                </Text>
              </View>
            )}

            <Text style={s.labelInput}>Powód (opcjonalnie)</Text>
            <TextInput
              style={[s.input, { height: 80 }]}
              placeholder="Wpisz powód..."
              value={powod}
              onChangeText={setPowod}
              multiline
            />

            <TouchableOpacity style={s.przycisk} onPress={zlozWniosek} disabled={loading}>
              <Text style={s.przyciskTekst}>
                {loading ? 'Wysyłanie...' : 'Złóż wniosek'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => {
              setModalVisible(false)
              setDataOd(null); setDataDo(null); setPowod('')
            }}>
              <Text style={s.anuluj}>Anuluj</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal edycji wniosku */}
      <Modal visible={modalEdycjaVisible} animationType="slide" transparent>
        <View style={s.modalTlo}>
          <View style={s.modal}>
            <Text style={s.modalTytul}>Edytuj wniosek</Text>

            <Text style={s.labelInput}>Data od</Text>
            <TouchableOpacity
              style={s.dataPicker}
              onPress={() => setPokazPickerOdEdycja(true)}>
              <Text style={dataOdEdycja ? s.dataPickerTekst : s.dataPickerPlaceholder}>
                {dataOdEdycja ? formatDatePL(dataOdEdycja) : 'Wybierz datę początkową'}
              </Text>
              <Text>📅</Text>
            </TouchableOpacity>

            <DateTimePickerModal
              isVisible={pokazPickerOdEdycja}
              mode="date"
              minimumDate={dzisiaj}
              onConfirm={(date) => {
                setPokazPickerOdEdycja(false)
                setDataOdEdycja(date)
                if (dataDoEdycja && date > dataDoEdycja) setDataDoEdycja(null)
              }}
              onCancel={() => setPokazPickerOdEdycja(false)}
            />

            <Text style={s.labelInput}>Data do</Text>
            <TouchableOpacity
              style={s.dataPicker}
              onPress={() => setPokazPickerDoEdycja(true)}>
              <Text style={dataDoEdycja ? s.dataPickerTekst : s.dataPickerPlaceholder}>
                {dataDoEdycja ? formatDatePL(dataDoEdycja) : 'Wybierz datę końcową'}
              </Text>
              <Text>📅</Text>
            </TouchableOpacity>

            <DateTimePickerModal
              isVisible={pokazPickerDoEdycja}
              mode="date"
              minimumDate={dataOdEdycja || dzisiaj}
              onConfirm={(date) => {
                setPokazPickerDoEdycja(false)
                setDataDoEdycja(date)
              }}
              onCancel={() => setPokazPickerDoEdycja(false)}
            />

            <Text style={s.labelInput}>Powód (opcjonalnie)</Text>
            <TextInput
              style={[s.input, { height: 80 }]}
              placeholder="Wpisz powód..."
              value={powodEdycja}
              onChangeText={setPowodEdycja}
              multiline
            />

            <TouchableOpacity
              style={s.przycisk}
              onPress={zapiszEdycje}
              disabled={loading}>
              <Text style={s.przyciskTekst}>
                {loading ? 'Zapisywanie...' : 'Zapisz zmiany'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => {
              setModalEdycjaVisible(false)
              setEdytowany(null)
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
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  powitanie: { fontSize: 22, fontWeight: 'bold', color: '#1a1a2e' },
  wyloguj: { color: '#ef4444', fontSize: 14 },
  saldoKarta: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16, elevation: 2 },
  saldoItem: { flex: 1, alignItems: 'center' },
  saldoLiczba: { fontSize: 28, fontWeight: 'bold', color: '#1a1a2e' },
  saldoLabel: { fontSize: 11, color: '#94a3b8', marginTop: 2 },
  saldoDivider: { width: 1, backgroundColor: '#e2e8f0' },
  przycisk: { backgroundColor: '#4f46e5', borderRadius: 10, padding: 16, alignItems: 'center', marginBottom: 16 },
  przyciskTekst: { color: '#fff', fontSize: 16, fontWeight: '600' },
  sekcja: { fontSize: 14, fontWeight: '600', color: '#64748b', marginBottom: 10 },
  pusto: { textAlign: 'center', color: '#94a3b8', marginTop: 40 },
  karta: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 10, elevation: 2 },
  kartaGora: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  daty: { fontSize: 15, fontWeight: '600', color: '#1a1a2e' },
  status: { fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
  powod: { fontSize: 13, color: '#64748b' },
  komentarz: { fontSize: 13, color: '#4f46e5', marginTop: 4 },
  akcjeRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  btnEdytuj: { flex: 1, backgroundColor: '#eef2ff', borderRadius: 8, padding: 8, alignItems: 'center' },
  btnEdytujTekst: { color: '#4f46e5', fontSize: 13, fontWeight: '600' },
  btnUsun: { flex: 1, backgroundColor: '#fef2f2', borderRadius: 8, padding: 8, alignItems: 'center' },
  btnUsunTekst: { color: '#ef4444', fontSize: 13, fontWeight: '600' },
  modalTlo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modal: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24 },
  modalTytul: { fontSize: 20, fontWeight: 'bold', marginBottom: 16, color: '#1a1a2e' },
  labelInput: { fontSize: 13, fontWeight: '600', color: '#475569', marginBottom: 6 },
  dataPicker: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 14, marginBottom: 12 },
  dataPickerTekst: { fontSize: 16, color: '#1a1a2e' },
  dataPickerPlaceholder: { fontSize: 16, color: '#94a3b8' },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 14, marginBottom: 12, fontSize: 16 },
  licznikBox: { backgroundColor: '#f1f5f9', borderRadius: 8, padding: 12, marginBottom: 12 },
  licznikTekst: { fontSize: 14, color: '#475569', marginBottom: 2 },
  anuluj: { textAlign: 'center', color: '#94a3b8', marginTop: 12, fontSize: 14 },
})