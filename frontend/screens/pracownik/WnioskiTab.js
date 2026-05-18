import { useEffect, useState } from 'react'
import {
  Alert, FlatList, Modal, RefreshControl, StyleSheet,
  Text, TextInput, TouchableOpacity, View
} from 'react-native'
import DateTimePickerModal from 'react-native-modal-datetime-picker'
import { supabase } from '../../lib/supabase'

export default function WnioskiTab({ profil, wnioski, pobierzWnioski, pobierzProfil, dniDostepne }) {
  const [modalVisible, setModalVisible] = useState(false)
  const [dataOd, setDataOd] = useState(null)
  const [dataDo, setDataDo] = useState(null)
  const [powod, setPowod] = useState('')
  const [loading, setLoading] = useState(false)
  const [pokazPickerOd, setPokazPickerOd] = useState(false)
  const [pokazPickerDo, setPokazPickerDo] = useState(false)
  const [dniRobocze, setDniRobocze] = useState(0)
  const [filtr, setFiltr] = useState('wszystkie')
  const [odswiezanie, setOdswiezanie] = useState(false)

  const [edytowany, setEdytowany] = useState(null)
  const [modalEdycjaVisible, setModalEdycjaVisible] = useState(false)
  const [pokazPickerOdEdycja, setPokazPickerOdEdycja] = useState(false)
  const [pokazPickerDoEdycja, setPokazPickerDoEdycja] = useState(false)
  const [dataOdEdycja, setDataOdEdycja] = useState(null)
  const [dataDoEdycja, setDataDoEdycja] = useState(null)
  const [powodEdycja, setPowodEdycja] = useState('')

  useEffect(() => {
    if (dataOd && dataDo) {
      obliczDniRobocze(dataOd, dataDo).then(setDniRobocze)
    } else {
      setDniRobocze(0)
    }
  }, [dataOd, dataDo])

  async function odswiezListe() {
    setOdswiezanie(true)
    await pobierzWnioski()
    await pobierzProfil()
    setOdswiezanie(false)
  }

  function formatDate(date) {
    if (!date) return null
    return new Date(date).toISOString().split('T')[0]
  }

  function formatDatePL(date) {
    if (!date) return null
    const d = new Date(date)
    return `${d.getDate().toString().padStart(2, '0')}.${(d.getMonth() + 1).toString().padStart(2, '0')}.${d.getFullYear()}`
  }

  async function obliczDniRobocze(od, doo) {
  if (!od || !doo) return 0
  const start = new Date(od)
  const end = new Date(doo)
  if (isNaN(start) || isNaN(end) || end < start) return 0

  const dataOdStr = formatDate(start)
  const dataDoStr = formatDate(end)
  
  console.log('szukam swiat od:', dataOdStr, 'do:', dataDoStr)

  const { data: swieta } = await supabase
    .from('swieta')
    .select('data')
    .gte('data', dataOdStr)
    .lte('data', dataDoStr)

  console.log('znalezione swieta:', swieta)

  const datySwiat = new Set((swieta || []).map(s => s.data))
  console.log('set swiat:', [...datySwiat])

  let liczba = 0
  const dzien = new Date(start)
  while (dzien <= end) {
    const dow = dzien.getDay()
    const dataStr = dzien.toISOString().split('T')[0]
    console.log('dzien:', dataStr, 'dow:', dow, 'jest w swietach:', datySwiat.has(dataStr))
    if (dow !== 0 && dow !== 6 && !datySwiat.has(dataStr)) {
      liczba++
    }
    dzien.setDate(dzien.getDate() + 1)
  }
  return liczba
}

  function sprawdzNachodzenie(od, doo) {
    const nowyOd = new Date(od)
    const nowyDo = new Date(doo)
    return wnioski
      .filter(w => w.status === 'zatwierdzony')
      .some(w => nowyOd <= new Date(w.data_do) && nowyDo >= new Date(w.data_od))
  }

  async function zlozWniosek() {
    if (!dataOd || !dataDo) { Alert.alert('Błąd', 'Wybierz obie daty'); return }
    if (dniRobocze <= 0) { Alert.alert('Błąd', 'Brak dni roboczych w wybranym zakresie'); return }
    if (dniRobocze > dniDostepne) { Alert.alert('Błąd', `Za mało dni. Dostępne: ${dniDostepne}`); return }
    if (sprawdzNachodzenie(dataOd, dataDo)) { Alert.alert('Błąd', 'Termin nachodzi na zatwierdzony urlop'); return }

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
      setDataOd(null); setDataDo(null); setPowod(''); setDniRobocze(0)
      pobierzWnioski(); pobierzProfil()
    }
    setLoading(false)
  }

  async function usunWniosek(id) {
    Alert.alert('Usuń wniosek', 'Czy na pewno?', [
      { text: 'Anuluj', style: 'cancel' },
      {
        text: 'Usuń', style: 'destructive',
        onPress: async () => {
          const { error } = await supabase.from('wnioski').delete().eq('id', id)
          if (error) Alert.alert('Błąd', error.message)
          else pobierzWnioski()
        }
      }
    ])
  }

  async function zapiszEdycje() {
    if (!dataOdEdycja || !dataDoEdycja) { Alert.alert('Błąd', 'Wybierz obie daty'); return }
    const dni = await obliczDniRobocze(dataOdEdycja, dataDoEdycja)
    if (dni <= 0) { Alert.alert('Błąd', 'Brak dni roboczych'); return }
    if (dni > dniDostepne) { Alert.alert('Błąd', `Za mało dni. Dostępne: ${dniDostepne}`); return }

    setLoading(true)
    const { error } = await supabase.from('wnioski')
      .update({ data_od: formatDate(dataOdEdycja), data_do: formatDate(dataDoEdycja), powod: powodEdycja })
      .eq('id', edytowany.id)
    if (error) Alert.alert('Błąd', error.message)
    else { setModalEdycjaVisible(false); setEdytowany(null); pobierzWnioski() }
    setLoading(false)
  }

  function kolorStatusu(status) {
    if (status === 'zatwierdzony') return '#22c55e'
    if (status === 'odrzucony') return '#ef4444'
    return '#f59e0b'
  }

  const przefiltrowane = wnioski.filter(w => {
    if (filtr === 'wszystkie') return true
    return w.status === filtr
  })

  const liczbaOczekujacych = wnioski.filter(w => w.status === 'oczekujący').length
  const dzisiaj = new Date()

  return (
    <View style={s.container}>
      <TouchableOpacity style={s.przycisk} onPress={() => setModalVisible(true)}>
        <Text style={s.przyciskTekst}>+ Nowy wniosek urlopowy</Text>
      </TouchableOpacity>

      <View style={s.filtryRow}>
        {['wszystkie', 'oczekujący', 'zatwierdzony', 'odrzucony'].map(f => (
          <TouchableOpacity
            key={f}
            style={[s.filtrBtn, filtr === f && s.filtrBtnActive]}
            onPress={() => setFiltr(f)}>
            <Text style={[s.filtrTekst, filtr === f && s.filtrTekstActive]}>
              {f === 'wszystkie' ? 'Wszystkie' :
               f === 'oczekujący' ? `Oczekujące${liczbaOczekujacych > 0 ? ` (${liczbaOczekujacych})` : ''}` :
               f === 'zatwierdzony' ? 'Zatwierdzone' : 'Odrzucone'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={przefiltrowane}
        keyExtractor={item => item.id}
        refreshControl={
          <RefreshControl
            refreshing={odswiezanie}
            onRefresh={odswiezListe}
            colors={['#4f46e5']}
          />
        }
        ListEmptyComponent={
          <Text style={s.pusto}>
            {filtr === 'wszystkie' ? 'Brak wniosków' : `Brak wniosków o statusie: ${filtr}`}
          </Text>
        }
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
            {item.status === 'oczekujący' && (
              <View style={s.akcjeRow}>
                <TouchableOpacity style={s.btnEdytuj} onPress={() => {
                  setEdytowany(item)
                  setDataOdEdycja(new Date(item.data_od))
                  setDataDoEdycja(new Date(item.data_do))
                  setPowodEdycja(item.powod || '')
                  setModalEdycjaVisible(true)
                }}>
                  <Text style={s.btnEdytujTekst}>✏️ Edytuj</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.btnUsun} onPress={() => usunWniosek(item.id)}>
                  <Text style={s.btnUsunTekst}>🗑️ Usuń</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      />

      {/* Modal nowego wniosku */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={s.modalTlo}>
          <View style={s.modal}>
            <Text style={s.modalTytul}>Nowy wniosek</Text>

            <Text style={s.labelInput}>Data od</Text>
            <TouchableOpacity style={s.dataPicker} onPress={() => setPokazPickerOd(true)}>
              <Text style={dataOd ? s.dataPickerTekst : s.dataPickerPlaceholder}>
                {dataOd ? formatDatePL(dataOd) : 'Wybierz datę początkową'}
              </Text>
              <Text>📅</Text>
            </TouchableOpacity>
            <DateTimePickerModal isVisible={pokazPickerOd} mode="date" minimumDate={dzisiaj}
              onConfirm={(date) => { setPokazPickerOd(false); setDataOd(date); if (dataDo && date > dataDo) setDataDo(null) }}
              onCancel={() => setPokazPickerOd(false)} />

            <Text style={s.labelInput}>Data do</Text>
            <TouchableOpacity style={s.dataPicker} onPress={() => setPokazPickerDo(true)}>
              <Text style={dataDo ? s.dataPickerTekst : s.dataPickerPlaceholder}>
                {dataDo ? formatDatePL(dataDo) : 'Wybierz datę końcową'}
              </Text>
              <Text>📅</Text>
            </TouchableOpacity>
            <DateTimePickerModal isVisible={pokazPickerDo} mode="date" minimumDate={dataOd || dzisiaj}
              onConfirm={(date) => { setPokazPickerDo(false); setDataDo(date) }}
              onCancel={() => setPokazPickerDo(false)} />

            {dniRobocze > 0 && (
              <View style={s.licznikBox}>
                <Text style={s.licznikTekst}>
                  Dni roboczych: <Text style={{ fontWeight: '700' }}>{dniRobocze}</Text>
                </Text>
                <Text style={[s.licznikTekst, { color: (dniDostepne - dniRobocze) >= 0 ? '#22c55e' : '#ef4444' }]}>
                  Pozostanie: <Text style={{ fontWeight: '700' }}>{dniDostepne - dniRobocze}</Text>
                </Text>
              </View>
            )}

            <Text style={s.labelInput}>Powód (opcjonalnie)</Text>
            <TextInput style={[s.input, { height: 80 }]} placeholder="Wpisz powód..."
              value={powod} onChangeText={setPowod} multiline />

            <TouchableOpacity style={s.przycisk} onPress={zlozWniosek} disabled={loading}>
              <Text style={s.przyciskTekst}>{loading ? 'Wysyłanie...' : 'Złóż wniosek'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => {
              setModalVisible(false); setDataOd(null); setDataDo(null); setPowod(''); setDniRobocze(0)
            }}>
              <Text style={s.anuluj}>Anuluj</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal edycji */}
      <Modal visible={modalEdycjaVisible} animationType="slide" transparent>
        <View style={s.modalTlo}>
          <View style={s.modal}>
            <Text style={s.modalTytul}>Edytuj wniosek</Text>

            <Text style={s.labelInput}>Data od</Text>
            <TouchableOpacity style={s.dataPicker} onPress={() => setPokazPickerOdEdycja(true)}>
              <Text style={dataOdEdycja ? s.dataPickerTekst : s.dataPickerPlaceholder}>
                {dataOdEdycja ? formatDatePL(dataOdEdycja) : 'Wybierz datę'}
              </Text>
              <Text>📅</Text>
            </TouchableOpacity>
            <DateTimePickerModal isVisible={pokazPickerOdEdycja} mode="date" minimumDate={dzisiaj}
              onConfirm={(date) => { setPokazPickerOdEdycja(false); setDataOdEdycja(date); if (dataDoEdycja && date > dataDoEdycja) setDataDoEdycja(null) }}
              onCancel={() => setPokazPickerOdEdycja(false)} />

            <Text style={s.labelInput}>Data do</Text>
            <TouchableOpacity style={s.dataPicker} onPress={() => setPokazPickerDoEdycja(true)}>
              <Text style={dataDoEdycja ? s.dataPickerTekst : s.dataPickerPlaceholder}>
                {dataDoEdycja ? formatDatePL(dataDoEdycja) : 'Wybierz datę'}
              </Text>
              <Text>📅</Text>
            </TouchableOpacity>
            <DateTimePickerModal isVisible={pokazPickerDoEdycja} mode="date" minimumDate={dataOdEdycja || dzisiaj}
              onConfirm={(date) => { setPokazPickerDoEdycja(false); setDataDoEdycja(date) }}
              onCancel={() => setPokazPickerDoEdycja(false)} />

            <Text style={s.labelInput}>Powód (opcjonalnie)</Text>
            <TextInput style={[s.input, { height: 80 }]} placeholder="Wpisz powód..."
              value={powodEdycja} onChangeText={setPowodEdycja} multiline />

            <TouchableOpacity style={s.przycisk} onPress={zapiszEdycje} disabled={loading}>
              <Text style={s.przyciskTekst}>{loading ? 'Zapisywanie...' : 'Zapisz zmiany'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => { setModalEdycjaVisible(false); setEdytowany(null) }}>
              <Text style={s.anuluj}>Anuluj</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 20, paddingTop: 10 },
  przycisk: { backgroundColor: '#4f46e5', borderRadius: 10, padding: 16, alignItems: 'center', marginBottom: 12 },
  przyciskTekst: { color: '#fff', fontSize: 16, fontWeight: '600' },
  filtryRow: { flexDirection: 'row', gap: 6, marginBottom: 12, flexWrap: 'wrap' },
  filtrBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, backgroundColor: '#f1f5f9', borderWidth: 1, borderColor: '#e2e8f0' },
  filtrBtnActive: { backgroundColor: '#eef2ff', borderColor: '#4f46e5' },
  filtrTekst: { fontSize: 12, color: '#64748b', fontWeight: '500' },
  filtrTekstActive: { color: '#4f46e5', fontWeight: '700' },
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