import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { useEffect, useState } from 'react'
import { ActivityIndicator, View } from 'react-native'
import { supabase } from './lib/supabase'
import LoginScreen from './screens/LoginScreen'
import RegisterScreen from './screens/RegisterScreen'
import PracownikScreen from './screens/PracownikScreen'
import KierownikScreen from './screens/KierownikScreen'
import HRScreen from './screens/HRScreen'

const Stack = createNativeStackNavigator()

export default function App() {
  const [session, setSession] = useState(null)
  const [rola, setRola] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) pobierzRole(session.user.id)
      else setLoading(false)
    })

    supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session) pobierzRole(session.user.id)
      else { setRola(null); setLoading(false) }
    })
  }, [])

  async function pobierzRole(userId) {
  const { data, error } = await supabase
    .from('profile')
    .select('rola')
    .eq('id', userId)
    .single()
  
  console.log('pobrana rola:', data?.rola, 'błąd:', error)
  setRola(data?.rola ?? 'pracownik')
  setLoading(false)
}

  if (loading) return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" color="#4f46e5" />
    </View>
  )

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!session ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </>
        ) : rola === 'kierownik' ? (
          <Stack.Screen name="Kierownik" component={KierownikScreen} />
        ) : rola === 'hr' ? (
          <Stack.Screen name="HR" component={HRScreen} />
        ) : (
          <Stack.Screen name="Pracownik" component={PracownikScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  )
}

