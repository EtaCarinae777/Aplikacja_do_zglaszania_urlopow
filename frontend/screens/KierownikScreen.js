import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { useEffect, useState } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { supabase } from '../lib/supabase'
import KalendarzKierownikaScreen from '../screens/'
import WnioskiKierownikaScreen from './WnioskiKierownikaScreen'

const Tab = createBottomTabNavigator()

export default function KierownikScreen() {
  const [profil, setProfil] = useState(null)
  const [liczbaOczekujacych, setLiczbaOczekujacych] = useState(0)

  useEffect(() => {
    pobierzProfil()
    pobierzLiczbeOczekujacych()
  }, [])

  async function pobierzProfil() {
    const { data: { user } } = await supabase.auth.getUser()
    const { data } = await supabase
      .from('profile').select('*').eq('id', user.id).single()
    setProfil(data)
  }

  async function pobierzLiczbeOczekujacych() {
    const { data } = await supabase
      .from('wnioski')
      .select('id')
      .eq('status', 'oczekujący')
    setLiczbaOczekujacych((data || []).length)
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={s.header}>
        <View>
          <Text style={s.tytul}>Panel kierownika</Text>
          <Text style={s.podtytul}>Cześć, {profil?.imie}</Text>
        </View>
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
        <Tab.Screen
          name="Wnioski"
          options={{
            tabBarLabel: '📋 Wnioski',
            tabBarBadge: liczbaOczekujacych > 0 ? liczbaOczekujacych : undefined,
            tabBarBadgeStyle: { backgroundColor: '#ef4444' },
          }}>
          {() => <WnioskiKierownikaScreen odswiezBadge={pobierzLiczbeOczekujacych} />}
        </Tab.Screen>
        <Tab.Screen
          name="Kalendarz"
          options={{ tabBarLabel: '📅 Kalendarz' }}
          component={KalendarzKierownikaScreen}
        />
      </Tab.Navigator>
    </View>
  )
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingTop: 60, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  tytul: { fontSize: 20, fontWeight: 'bold', color: '#1a1a2e' },
  podtytul: { fontSize: 13, color: '#94a3b8', marginTop: 2 },
  wyloguj: { color: '#ef4444', fontSize: 14 },
})