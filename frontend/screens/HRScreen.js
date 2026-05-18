import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { useEffect, useState } from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { supabase } from '../lib/supabase'
import HRPracownicyScreen from './HRPracownicyScreen'
import HRWnioskiScreen from './HRWnioskiScreen'

const Tab = createBottomTabNavigator()

export default function HRScreen() {
  const [profil, setProfil] = useState(null)

  useEffect(() => {
    pobierzProfil()
  }, [])

  async function pobierzProfil() {
    const { data: { user } } = await supabase.auth.getUser()
    const { data } = await supabase
      .from('profile').select('*').eq('id', user.id).single()
    setProfil(data)
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={s.header}>
        <View>
          <Text style={s.tytul}>Panel HR</Text>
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
          name="Pracownicy"
          options={{ tabBarLabel: '👥 Pracownicy' }}
          component={HRPracownicyScreen}
        />
        <Tab.Screen
          name="Wnioski"
          options={{ tabBarLabel: '📄 Wnioski i PDF' }}
          component={HRWnioskiScreen}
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