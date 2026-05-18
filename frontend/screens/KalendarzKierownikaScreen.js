import { useEffect, useState } from 'react'
import { ScrollView, StyleSheet, Text } from 'react-native'
import { supabase } from '../lib/supabase'
import KalendarzUrlopowy from '../components/KalendarzUrlopowy'

export default function KalendarzKierownikaScreen() {
  const [wnioski, setWnioski] = useState([])

  useEffect(() => {
    pobierzWnioski()
  }, [])

  async function pobierzWnioski() {
    const { data } = await supabase
      .from('wnioski')
      .select('*, profile(id, imie, nazwisko)')
      .eq('status', 'zatwierdzony')
      .order('data_od', { ascending: true })
    setWnioski(data || [])
  }

  return (
    <ScrollView style={s.container}>
      <Text style={s.tytul}>Kalendarz urlopów</Text>
      <KalendarzUrlopowy wnioski={wnioski} pokazLegendePracownikow={true} />
    </ScrollView>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 20, paddingTop: 10 },
  tytul: { fontSize: 20, fontWeight: 'bold', color: '#1a1a2e', marginBottom: 16 },
})