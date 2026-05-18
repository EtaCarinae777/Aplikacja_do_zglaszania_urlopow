import { useEffect, useState } from 'react'
import {
  Alert, FlatList, Modal, RefreshControl, StyleSheet,
  Text, TextInput, TouchableOpacity, View
} from 'react-native'
import { supabase } from '../lib/supabase'

export default function WnioskiKierownikaScreen({ odswiezBadge }) {
  const [wnioski, setWnioski] = useState([])
  const [wybrany, setWybrany] = useState(null)
  const [komentarz, setKomentarz] = useState('')
  const [loading, setLoading] = useState(false)
  const [odswiezanie, setOdswiezanie] = useState(false)
  const [filtr, setFiltr] = useState('wszystkie')
  const [dniRoboczePerId, setDniRoboczePerId] = useState({})

  useEffect(() => {
    pobierzWnioski()
  }, [])

  useEffect(() => {
    if (wnioski.length > 0) przeliczDni()
  }, [wnioski])

  async function obliczDniRobocze(od, doo) {
    if (!od || !doo) return 0
    const start = new Date(od)
    const end = new Date(doo)
    if (isNaN(start) || isNaN(end) || end < start) return 0

    const { data: swieta } = await supabase
      .from('swieta').select('data')
      .gte('data', od)
      .lte('data', doo)

    const datySwiat = new Set((swieta || []).map(s => s.data))
    let liczba = 0
    const dzien = new Date(start)
    while (dzien <= end) {
      const dow = dzien.getDay()
      const dataStr = dzien.toISOString().split('T')[0]
      if (dow !== 0 && dow !== 6 && !datySwiat.has(dataStr)) liczba++
      dzien.setDate(dzien.getDate() + 1)
    }
    return liczba
  }

  async function przeliczDni() {
    const wyniki = {}
    for (const w of wnioski) {
      wyniki[w.id] = await obliczDniRobocze(w.data_od, w.data_do)
    }
    setDniRoboczePerId(wyniki)
  }

  async function pobierzWnioski() {
    const { data } = await supabase
      .from('wnioski')
      .select('*, profile(id, imie, nazwisko, dni_urlopowe)')
      .order('created_at', { ascending: false })

    if (!data) { setWnioski([]); return }

    // Oblicz saldo per pracownik na podstawie zatwierdzonych wnioskow
    const pracownicyIds = [...new Set(data.map(w => w.pracownik_id))]
    const salda = {}

    for (const id of pracownicyIds) {
      const zatwierdzone = data.filter(w =>
        w.pracownik_id === id && w.status === 'zatwierdzony'
      )
      const wykorzystane = await Promise.all(
        zatwierdzone.map(w => obliczDniRobocze(w.data_od, w.data_do))
      )
      salda[id] = wykorzystane.reduce((sum, d) => sum + d, 0)
    }

    const wnioskiZSaldem = data.map(w => ({
      ...w,
      saldoObliczone: (w.profile?.dni_urlopowe ?? 0) - (salda[w.pracownik_id] ?? 0)
    }))

    setWnioski(wnioskiZSaldem)
  }

  async function odswiezListe() {
    setOdswiezanie(true)
    await pobierzWnioski()
    await odswiezBadge?.()
    setOdswiezanie(false)
  }

  async function sprawdzNachodzenie(wniosek) {
    const { data } = await supabase
      .from('wnioski')
      .select('*')
      .eq('pracownik_id', wniosek.pracownik_id)
      .eq('status', 'zatwierdzony')
      .neq('id', wniosek.id)

    if (!data || data.length === 0) return false
    const nowyOd = new Date(wniosek.data_od)
    const nowyDo = new Date(wniosek.data_do)
    return data.some(w =>
      nowyOd <= new Date(w.data_do) && nowyDo >= new Date(w.data_od)
    )
  }

  async function zaktualizujStatus(status) {
    setLoading(true)
    if (status === 'zatwierdzony') {
      const nachodza = await sprawdzNachodzenie(wybrany)
      if (nachodza) {
        Alert.alert(
          'Uwaga — nakładające się urlopy',
          'Ten pracownik ma już zatwierdzony urlop w tym terminie. Czy na pewno chcesz zatwierdzić?',
          [
            { text: 'Anuluj', style: 'cancel', onPress: () => setLoading(false) },
            {
              text: 'Zatwierdź mimo to', style: 'destructive',
              onPress: async () => await wykonajAktualizacje(status)
            }
          ]
        )
        return
      }
    }
    await wykonajAktualizacje(status)
  }

  async function wykonajAktualizacje(status) {
    const { error } = await supabase
      .from('wnioski')
      .update({ status, komentarz_kierownika: komentarz })
      .eq('id', wybrany.id)

    if (error) {
      Alert.alert('Błąd', error.message)
      setLoading(false)
      return
    }

    setWybrany(null)
    setKomentarz('')
    odswiezBadge?.()
    await pobierzWnioski()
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

  return (
    <View style={s.container}>
      {liczbaOczekujacych > 0 && (
        <View style={s.badge}>
          <Text style={s.badgeTekst}>
            {liczbaOczekujacych} wniosek{liczbaOczekujacych > 1 ? 'ów' : ''} czeka na decyzję
          </Text>
        </View>
      )}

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
          <RefreshControl refreshing={odswiezanie} onRefresh={odswiezListe} colors={['#4f46e5']} />
        }
        ListEmptyComponent={<Text style={s.pusto}>Brak wniosków</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity style={s.karta} onPress={() => setWybrany(item)}>
            <View style={s.kartaGora}>
              <Text style={s.imie}>{item.profile?.imie} {item.profile?.nazwisko}</Text>
              <Text style={[s.status, { color: kolorStatusu(item.status) }]}>{item.status}</Text>
            </View>
            <Text style={s.daty}>{item.data_od} → {item.data_do}
              <Text style={s.dni}> ({dniRoboczePerId[item.id] ?? '...'} dni rob.)</Text>
            </Text>
            <Text style={s.saldo}>Saldo: {item.saldoObliczone ?? 0} dni dostępnych</Text>
            {item.powod ? <Text style={s.powod}>{item.powod}</Text> : null}
          </TouchableOpacity>
        )}
      />

      <Modal visible={!!wybrany} animationType="slide" transparent>
        <View style={s.modalTlo}>
          <View style={s.modal}>
            <Text style={s.modalTytul}>
              {wybrany?.profile?.imie} {wybrany?.profile?.nazwisko}
            </Text>
            <Text style={s.modalDaty}>
              {wybrany?.data_od} → {wybrany?.data_do}{'  '}
              ({dniRoboczePerId[wybrany?.id] ?? '...'} dni rob.)
            </Text>

            <View style={s.saldoBox}>
              <Text style={s.saldoBoxTekst}>
                Dostępne dni pracownika:{' '}
                <Text style={{
                  fontWeight: '700',
                  color: (wybrany?.saldoObliczone ?? 0) > 0 ? '#22c55e' : '#ef4444'
                }}>
                  {wybrany?.saldoObliczone ?? 0} dni
                </Text>
              </Text>
            </View>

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

            {wybrany?.status === 'oczekujący' ? (
              <>
                <TouchableOpacity
                  style={[s.przycisk, { backgroundColor: '#22c55e' }]}
                  onPress={() => zaktualizujStatus('zatwierdzony')}
                  disabled={loading}>
                  <Text style={s.przyciskTekst}>
                    {loading ? 'Zapisywanie...' : '✓ Zatwierdź'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[s.przycisk, { backgroundColor: '#ef4444', marginTop: 10 }]}
                  onPress={() => zaktualizujStatus('odrzucony')}
                  disabled={loading}>
                  <Text style={s.przyciskTekst}>
                    {loading ? 'Zapisywanie...' : '✗ Odrzuć'}
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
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
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 20, paddingTop: 10 },
  badge: { backgroundColor: '#fef3c7', borderRadius: 8, padding: 10, marginBottom: 12 },
  badgeTekst: { color: '#92400e', fontSize: 13, fontWeight: '600', textAlign: 'center' },
  filtryRow: { flexDirection: 'row', gap: 6, marginBottom: 12, flexWrap: 'wrap' },
  filtrBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, backgroundColor: '#f1f5f9', borderWidth: 1, borderColor: '#e2e8f0' },
  filtrBtnActive: { backgroundColor: '#eef2ff', borderColor: '#4f46e5' },
  filtrTekst: { fontSize: 12, color: '#64748b', fontWeight: '500' },
  filtrTekstActive: { color: '#4f46e5', fontWeight: '700' },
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
  modalDaty: { fontSize: 14, color: '#64748b', marginBottom: 8 },
  saldoBox: { backgroundColor: '#f1f5f9', borderRadius: 8, padding: 10, marginBottom: 12 },
  saldoBoxTekst: { fontSize: 13, color: '#475569' },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 14, marginBottom: 14, fontSize: 16 },
  przycisk: { borderRadius: 10, padding: 16, alignItems: 'center' },
  przyciskTekst: { color: '#fff', fontSize: 16, fontWeight: '600' },
  juzDecyzja: { backgroundColor: '#f1f5f9', borderRadius: 8, padding: 12, marginBottom: 8 },
  anuluj: { textAlign: 'center', color: '#94a3b8', marginTop: 16, fontSize: 14 },
})