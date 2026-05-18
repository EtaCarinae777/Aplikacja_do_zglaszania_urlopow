import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Calendar } from 'react-native-calendars'
import { supabase } from '../lib/supabase'

const KOLORY_PRACOWNIKOW = [
  '#4f46e5', '#0891b2', '#059669', '#dc2626',
  '#d97706', '#7c3aed', '#db2777', '#065f46',
]

export default function KalendarzUrlopowy({ wnioski = [], pokazLegendePracownikow = false }) {
  const [markedDates, setMarkedDates] = useState({})
  const [pracownicy, setPracownicy] = useState([])

  useEffect(() => {
    budujKalendarz()
  }, [wnioski])

  async function budujKalendarz() {
    const rok = new Date().getFullYear()

    // Pobierz święta
    const { data: swieta } = await supabase
      .from('swieta')
      .select('data, nazwa')
      .gte('data', `${rok}-01-01`)
      .lte('data', `${rok + 1}-12-31`)

    const daty = {}

    // Dodaj weekendy
    for (let m = 1; m <= 12; m++) {
      const dni = new Date(rok, m, 0).getDate()
      for (let d = 1; d <= dni; d++) {
        const data = new Date(rok, m - 1, d)
        const dow = data.getDay()
        if (dow === 0 || dow === 6) {
          const key = data.toISOString().split('T')[0]
          daty[key] = {
            selected: true,
            selectedColor: '#f1f5f9',
            selectedTextColor: '#94a3b8',
          }
        }
      }
    }

    // Dodaj święta
    ;(swieta || []).forEach(s => {
      daty[s.data] = {
        selected: true,
        selectedColor: '#fef3c7',
        selectedTextColor: '#92400e',
        dotColor: '#f59e0b',
        marked: true,
      }
    })

    // Buduj mapę kolorów per pracownik (dla widoku kierownika)
    const kolorMap = {}
    const unikalni = []
    if (pokazLegendePracownikow) {
      wnioski.forEach(w => {
        const id = w.profile?.id || w.pracownik_id
        if (id && !kolorMap[id]) {
          kolorMap[id] = KOLORY_PRACOWNIKOW[unikalni.length % KOLORY_PRACOWNIKOW.length]
          unikalni.push({
            id,
            imie: w.profile?.imie ?? '',
            nazwisko: w.profile?.nazwisko ?? '',
          })
        }
      })
      setPracownicy(unikalni.map(p => ({ ...p, kolor: kolorMap[p.id] })))
    }

    // Dodaj urlopy
    wnioski
      .filter(w => w.status === 'zatwierdzony')
      .forEach(w => {
        const id = w.profile?.id || w.pracownik_id
        // Dla pracownika — jeden kolor; dla kierownika — kolor per osoba
        const kolor = pokazLegendePracownikow
          ? kolorMap[id]
          : '#4f46e5'

        if (!kolor) return
        const dzien = new Date(w.data_od)
        const end = new Date(w.data_do)
        while (dzien <= end) {
          const key = dzien.toISOString().split('T')[0]
          daty[key] = {
            color: kolor,
            textColor: '#ffffff',
            startingDay: key === w.data_od,
            endingDay: key === w.data_do,
          }
          dzien.setDate(dzien.getDate() + 1)
        }
      })

    setMarkedDates(daty)
  }

  return (
    <View>
      <Calendar
        markingType="period"
        markedDates={markedDates}
        style={s.kalendarz}
        theme={{
          todayTextColor: '#4f46e5',
          arrowColor: '#4f46e5',
        }}
        dayComponent={({ date, state, marking }) => {
          const dow = new Date(date.dateString).getDay()
          const isWeekend = dow === 0 || dow === 6
          const isSwięto = marking?.dotColor === '#f59e0b'
          const isUrlop = marking?.color &&
            marking.color !== '#fef3c7' &&
            marking.color !== '#f1f5f9'

          return (
            <View style={[
              s.dzienContainer,
              isUrlop && { backgroundColor: marking.color },
              isSwięto && !isUrlop && { backgroundColor: '#fef3c7' },
              isWeekend && !isUrlop && !isSwięto && { backgroundColor: '#f1f5f9' },
            ]}>
              <Text style={[
                s.dzienTekst,
                state === 'disabled' && { color: '#d1d5db' },
                isUrlop && { color: '#fff', fontWeight: '700' },
                isSwięto && !isUrlop && { color: '#92400e' },
                isWeekend && !isUrlop && !isSwięto && { color: '#94a3b8' },
              ]}>
                {date.day}
              </Text>
              {isSwięto && !isUrlop && <View style={s.swietoDot} />}
            </View>
          )
        }}
      />

      {/* Legenda */}
      <View style={s.legenda}>
        {pokazLegendePracownikow ? (
          pracownicy.map(p => (
            <View key={p.id} style={s.legendaItem}>
              <View style={[s.legendaDot, { backgroundColor: p.kolor }]} />
              <Text style={s.legendaTekst}>{p.imie} {p.nazwisko}</Text>
            </View>
          ))
        ) : (
          <View style={s.legendaItem}>
            <View style={[s.legendaDot, { backgroundColor: '#4f46e5' }]} />
            <Text style={s.legendaTekst}>Zatwierdzony urlop</Text>
          </View>
        )}
        <View style={s.legendaItem}>
          <View style={[s.legendaDot, { backgroundColor: '#fef3c7', borderWidth: 1, borderColor: '#fbbf24' }]} />
          <Text style={s.legendaTekst}>Święto</Text>
        </View>
        <View style={s.legendaItem}>
          <View style={[s.legendaDot, { backgroundColor: '#f1f5f9', borderWidth: 1, borderColor: '#e2e8f0' }]} />
          <Text style={s.legendaTekst}>Weekend</Text>
        </View>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  kalendarz: { borderRadius: 12, elevation: 2, marginBottom: 12 },
  dzienContainer: { width: 32, height: 32, borderRadius: 6, justifyContent: 'center', alignItems: 'center' },
  dzienTekst: { fontSize: 13, color: '#1a1a2e' },
  swietoDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#f59e0b', marginTop: 1 },
  legenda: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 },
  legendaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendaDot: { width: 14, height: 14, borderRadius: 3 },
  legendaTekst: { fontSize: 12, color: '#64748b' },
})