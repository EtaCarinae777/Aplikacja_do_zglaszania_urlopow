import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { useEffect, useState } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { supabase } from '../lib/supabase'
import KalendarzTab from './pracownik/KalendarzTab'
import WnioskiTab from './pracownik/WnioskiTab'

const Tab = createBottomTabNavigator()

export default function PracownikScreen() {
  const [profil, setProfil] = useState(null)
  const [wnioski, setWnioski] = useState([])
  const [zaznaczoneDaty, setZaznaczoneDaty] = useState({})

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
    const lista = data || []
    setWnioski(lista)
    setZaznaczoneDaty(budujZaznaczoneDaty(lista))
  }

  function budujZaznaczoneDaty(wnioski) {
    const daty = {}
    wnioski.filter(w => w.status === 'zatwierdzony').forEach(w => {
      const dzien = new Date(w.data_od)
      const end = new Date(w.data_do)
      while (dzien <= end) {
        const key = dzien.toISOString().split('T')[0]
        daty[key] = {
          color: '#4f46e5',
          textColor: '#ffffff',
          startingDay: key === w.data_od,
          endingDay: key === w.data_do,
        }
        dzien.setDate(dzien.getDate() + 1)
      }
    })
    return daty
  }

  const dniDostepne = profil
    ? profil.dni_urlopowe - profil.dni_wykorzystane
    : 0

  const liczbaOczekujacych = wnioski.filter(w => w.status === 'oczekujący').length

  return (
    <View style={{ flex: 1 }}>
      <View style={s.header}>
        <Text style={s.powitanie}>Cześć, {profil?.imie} 👋</Text>
        <TouchableOpacity onPress={() => supabase.auth.signOut()}>
          <Text style={s.wyloguj}>Wyloguj</Text>
        </TouchableOpacity>
      </View>

      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: '#4f46e5',
          tabBarInactiveTintColor: '#94a3b8',
          tabBarStyle: { borderTopColor: '#e2e8f0' },
          tabBarLabelStyle: { fontSize: 13, fontWeight: '600' },
        }}>
        <Tab.Screen name="Kalendarz" options={{ tabBarLabel: '📅 Kalendarz' }}>
          {() => (
            <KalendarzTab
              profil={profil}
              wnioski={wnioski}
              dniDostepne={dniDostepne}
            />
          )}
        </Tab.Screen>
        <Tab.Screen
          name="Wnioski"
          options={{
            tabBarLabel: '📋 Wnioski',
            tabBarBadge: liczbaOczekujacych > 0 ? liczbaOczekujacych : undefined,
            tabBarBadgeStyle: { backgroundColor: '#4f46e5' },
          }}>
          {() => (
            <WnioskiTab
              profil={profil}
              wnioski={wnioski}
              pobierzWnioski={pobierzWnioski}
              pobierzProfil={pobierzProfil}
              dniDostepne={dniDostepne}
            />
          )}
        </Tab.Screen>
      </Tab.Navigator>
    </View>
  )
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingTop: 60, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  powitanie: { fontSize: 20, fontWeight: 'bold', color: '#1a1a2e' },
  wyloguj: { color: '#ef4444', fontSize: 14 },
})