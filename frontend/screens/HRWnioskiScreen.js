import * as Print from 'expo-print'
import * as Sharing from 'expo-sharing'
import { useEffect, useState } from 'react'
import {
  ActivityIndicator, FlatList, StyleSheet,
  Text, TouchableOpacity, View
} from 'react-native'
import { supabase } from '../lib/supabase'

export default function HRWnioskiScreen() {
  const [pracownicy, setPracownicy] = useState([])
  const [wybranyPracownik, setWybranyPracownik] = useState(null)
  const [wnioski, setWnioski] = useState([])
  const [loading, setLoading] = useState(false)
  const [generowanie, setGenerowanie] = useState(false)

  useEffect(() => {
    pobierzPracownikow()
  }, [])

  useEffect(() => {
    if (wybranyPracownik) pobierzWnioski(wybranyPracownik.id)
  }, [wybranyPracownik])

  async function pobierzPracownikow() {
    const { data } = await supabase
      .from('profile')
      .select('*')
      .eq('rola', 'pracownik')
      .order('nazwisko', { ascending: true })
    setPracownicy(data || [])
  }

  async function pobierzWnioski(pracownikId) {
    setLoading(true)
    const { data } = await supabase
      .from('wnioski')
      .select('*')
      .eq('pracownik_id', pracownikId)
      .order('created_at', { ascending: false })
    setWnioski(data || [])
    setLoading(false)
  }

  function kolorStatusu(status) {
    if (status === 'zatwierdzony') return '#22c55e'
    if (status === 'odrzucony') return '#ef4444'
    return '#f59e0b'
  }

  function kolorStatusuHex(status) {
    if (status === 'zatwierdzony') return '#22c55e'
    if (status === 'odrzucony') return '#ef4444'
    return '#f59e0b'
  }

  async function generujPDF() {
    if (!wybranyPracownik || wnioski.length === 0) return
    setGenerowanie(true)

    const dzisiaj = new Date().toLocaleDateString('pl-PL')
    const dostepne = wybranyPracownik.dni_urlopowe - wybranyPracownik.dni_wykorzystane

    const wiersze = wnioski.map((w, i) => `
      <tr style="background: ${i % 2 === 0 ? '#f9fafb' : '#ffffff'}">
        <td style="padding: 10px 14px; border-bottom: 1px solid #e5e7eb;">${w.data_od}</td>
        <td style="padding: 10px 14px; border-bottom: 1px solid #e5e7eb;">${w.data_do}</td>
        <td style="padding: 10px 14px; border-bottom: 1px solid #e5e7eb;">
          <span style="
            display: inline-block;
            padding: 3px 10px;
            border-radius: 12px;
            font-size: 12px;
            font-weight: 600;
            background: ${kolorStatusuHex(w.status)}22;
            color: ${kolorStatusuHex(w.status)};
          ">${w.status}</span>
        </td>
        <td style="padding: 10px 14px; border-bottom: 1px solid #e5e7eb; color: #6b7280; font-size: 13px;">${w.powod || '—'}</td>
        <td style="padding: 10px 14px; border-bottom: 1px solid #e5e7eb; color: #6b7280; font-size: 13px;">${w.komentarz_kierownika || '—'}</td>
      </tr>
    `).join('')

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; color: #1f2937; }
          h1 { font-size: 22px; color: #1f2937; margin-bottom: 4px; }
          .subtitle { font-size: 14px; color: #6b7280; margin-bottom: 24px; }
          .info-box { background: #f3f4f6; border-radius: 8px; padding: 16px; margin-bottom: 24px; display: flex; gap: 32px; }
          .info-item { display: inline-block; margin-right: 32px; }
          .info-label { font-size: 12px; color: #6b7280; display: block; margin-bottom: 2px; }
          .info-value { font-size: 16px; font-weight: 700; color: #1f2937; }
          .info-value.green { color: #22c55e; }
          table { width: 100%; border-collapse: collapse; margin-top: 8px; }
          th { background: #4f46e5; color: white; padding: 12px 14px; text-align: left; font-size: 13px; }
          th:first-child { border-radius: 6px 0 0 6px; }
          th:last-child { border-radius: 0 6px 6px 0; }
          .footer { margin-top: 32px; font-size: 12px; color: #9ca3af; text-align: right; }
        </style>
      </head>
      <body>
        <h1>Raport urlopowy</h1>
        <p class="subtitle">Wygenerowano: ${dzisiaj}</p>

        <div class="info-box">
          <div class="info-item">
            <span class="info-label">Pracownik</span>
            <span class="info-value">${wybranyPracownik.imie} ${wybranyPracownik.nazwisko}</span>
          </div>
          <div class="info-item">
            <span class="info-label">E-mail</span>
            <span class="info-value" style="font-size:13px">${wybranyPracownik.email}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Przyznane dni</span>
            <span class="info-value">${wybranyPracownik.dni_urlopowe}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Wykorzystane</span>
            <span class="info-value">${wybranyPracownik.dni_wykorzystane}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Dostępne</span>
            <span class="info-value green">${dostepne}</span>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Data od</th>
              <th>Data do</th>
              <th>Status</th>
              <th>Powód</th>
              <th>Komentarz kierownika</th>
            </tr>
          </thead>
          <tbody>
            ${wiersze}
          </tbody>
        </table>

        <p class="footer">System zgłaszania urlopów • Łącznie wniosków: ${wnioski.length}</p>
      </body>
      </html>
    `

    try {
      const { uri } = await Print.printToFileAsync({ html, base64: false })
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: `Raport urlopowy — ${wybranyPracownik.imie} ${wybranyPracownik.nazwisko}`,
        UTI: 'com.adobe.pdf',
      })
    } catch (e) {
      console.error('Błąd generowania PDF:', e)
    }

    setGenerowanie(false)
  }

  const inicjaly = (imie, nazwisko) =>
    `${imie?.[0] ?? ''}${nazwisko?.[0] ?? ''}`.toUpperCase()

  return (
    <View style={s.container}>
      {!wybranyPracownik ? (
        <>
          <Text style={s.sekcja}>Wybierz pracownika</Text>
          <FlatList
            data={pracownicy}
            keyExtractor={item => item.id}
            ListEmptyComponent={<Text style={s.pusto}>Brak pracowników</Text>}
            renderItem={({ item }) => {
              const dostepne = item.dni_urlopowe - item.dni_wykorzystane
              return (
                <TouchableOpacity
                  style={s.karta}
                  onPress={() => setWybranyPracownik(item)}>
                  <View style={s.kartaGora}>
                    <View style={s.avatar}>
                      <Text style={s.avatarTekst}>
                        {inicjaly(item.imie, item.nazwisko)}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.imie}>{item.imie} {item.nazwisko}</Text>
                      <Text style={s.email}>{item.email}</Text>
                    </View>
                  </View>
                  <View style={s.saldoRow}>
                    <Text style={s.saldoTekst}>
                      Urlop: {item.dni_wykorzystane}/{item.dni_urlopowe} dni
                    </Text>
                    <Text style={[s.saldoDostepne, {
                      color: dostepne > 5 ? '#22c55e' : dostepne > 0 ? '#f59e0b' : '#ef4444'
                    }]}>
                      {dostepne} dostępnych
                    </Text>
                  </View>
                </TouchableOpacity>
              )
            }}
          />
        </>
      ) : (
        <>
          <View style={s.pracownikHeader}>
            <TouchableOpacity onPress={() => { setWybranyPracownik(null); setWnioski([]) }}>
              <Text style={s.powrot}>← Wróć</Text>
            </TouchableOpacity>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={s.pracownikImie}>
                {wybranyPracownik.imie} {wybranyPracownik.nazwisko}
              </Text>
              <Text style={s.pracownikEmail}>{wybranyPracownik.email}</Text>
            </View>
          </View>

          <View style={s.saldoKarta}>
            <View style={s.saldoItem}>
              <Text style={s.saldoLiczba}>{wybranyPracownik.dni_urlopowe}</Text>
              <Text style={s.saldoLabel}>przyznane</Text>
            </View>
            <View style={s.saldoDivider} />
            <View style={s.saldoItem}>
              <Text style={s.saldoLiczba}>{wybranyPracownik.dni_wykorzystane}</Text>
              <Text style={s.saldoLabel}>wykorzystane</Text>
            </View>
            <View style={s.saldoDivider} />
            <View style={s.saldoItem}>
              <Text style={[s.saldoLiczba, {
                color: (wybranyPracownik.dni_urlopowe - wybranyPracownik.dni_wykorzystane) > 0
                  ? '#22c55e' : '#ef4444'
              }]}>
                {wybranyPracownik.dni_urlopowe - wybranyPracownik.dni_wykorzystane}
              </Text>
              <Text style={s.saldoLabel}>dostępne</Text>
            </View>
          </View>

          {loading ? (
            <ActivityIndicator size="large" color="#4f46e5" style={{ marginTop: 40 }} />
          ) : (
            <>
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
                    {item.powod
                      ? <Text style={s.powod}>{item.powod}</Text>
                      : null}
                    {item.komentarz_kierownika
                      ? <Text style={s.komentarz}>💬 {item.komentarz_kierownika}</Text>
                      : null}
                  </View>
                )}
              />

              {wnioski.length > 0 && (
                <TouchableOpacity
                  style={[s.pdfBtn, generowanie && { opacity: 0.7 }]}
                  onPress={generujPDF}
                  disabled={generowanie}>
                  {generowanie
                    ? <ActivityIndicator color="#fff" />
                    : <Text style={s.pdfBtnTekst}>📄 Generuj PDF</Text>
                  }
                </TouchableOpacity>
              )}
            </>
          )}
        </>
      )}
    </View>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 20, paddingTop: 10 },
  sekcja: { fontSize: 14, fontWeight: '600', color: '#64748b', marginBottom: 12 },
  pusto: { textAlign: 'center', color: '#94a3b8', marginTop: 40 },
  karta: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, elevation: 2 },
  kartaGora: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#e0e7ff', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  avatarTekst: { fontSize: 14, fontWeight: '700', color: '#4f46e5' },
  imie: { fontSize: 15, fontWeight: '600', color: '#1a1a2e' },
  email: { fontSize: 12, color: '#94a3b8' },
  saldoRow: { flexDirection: 'row', justifyContent: 'space-between' },
  saldoTekst: { fontSize: 12, color: '#64748b' },
  saldoDostepne: { fontSize: 12, fontWeight: '600' },
  pracownikHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  powrot: { color: '#4f46e5', fontSize: 14, fontWeight: '600' },
  pracownikImie: { fontSize: 16, fontWeight: '700', color: '#1a1a2e' },
  pracownikEmail: { fontSize: 12, color: '#94a3b8' },
  saldoKarta: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16, elevation: 2 },
  saldoItem: { flex: 1, alignItems: 'center' },
  saldoLiczba: { fontSize: 26, fontWeight: 'bold', color: '#1a1a2e' },
  saldoLabel: { fontSize: 11, color: '#94a3b8', marginTop: 2 },
  saldoDivider: { width: 1, backgroundColor: '#e2e8f0' },
  daty: { fontSize: 14, fontWeight: '600', color: '#1a1a2e', flex: 1 },
  status: { fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
  powod: { fontSize: 13, color: '#64748b', marginTop: 4 },
  komentarz: { fontSize: 13, color: '#4f46e5', marginTop: 4 },
  pdfBtn: { backgroundColor: '#4f46e5', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 8, marginBottom: 20 },
  pdfBtnTekst: { color: '#fff', fontSize: 16, fontWeight: '600' },
})