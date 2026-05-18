import { StyleSheet, Text, View } from 'react-native'
import KalendarzUrlopowy from '../../components/KalendarzUrlopowy'

export default function KalendarzTab({ profil, wnioski, dniDostepne }) {
  return (
    <View style={s.container}>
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

      <Text style={s.sekcja}>Mój kalendarz urlopowy</Text>
      <KalendarzUrlopowy wnioski={wnioski} pokazLegendePracownikow={false} />
    </View>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 20 },
  saldoKarta: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16, elevation: 2 },
  saldoItem: { flex: 1, alignItems: 'center' },
  saldoLiczba: { fontSize: 28, fontWeight: 'bold', color: '#1a1a2e' },
  saldoLabel: { fontSize: 11, color: '#94a3b8', marginTop: 2 },
  saldoDivider: { width: 1, backgroundColor: '#e2e8f0' },
  sekcja: { fontSize: 14, fontWeight: '600', color: '#64748b', marginBottom: 10 },
})