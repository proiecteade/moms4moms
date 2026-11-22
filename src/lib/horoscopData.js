import { createClient } from '@/lib/supabase/server'

// Luna curentă după ora României, format AAAA-LL.
export function currentMonth() {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Bucharest', year: 'numeric', month: '2-digit' }).formatToParts(new Date())
  return `${p.find(x => x.type === 'year').value}-${p.find(x => x.type === 'month').value}`
}

// Luna cerută; fără lună cerută: luna curentă (sau cea mai recentă publicată de dinainte),
// chiar dacă luna următoare e deja publicată. Cu preview=true, un admin logat vede și ciornele (RLS decide).
export async function loadMonth({ month, preview } = {}) {
  const supabase = await createClient()
  const base = () => {
    let q = supabase.from('horoscope_months').select('*')
    if (!preview) q = q.eq('status', 'published')
    return q
  }
  let m = null
  if (month) {
    const { data } = await base().eq('month', month).limit(1)
    m = data?.[0] || null
  } else {
    const { data } = await base().lte('month', currentMonth()).order('month', { ascending: false }).limit(1)
    m = data?.[0] || null
    if (!m) {
      const { data: any } = await base().order('month', { ascending: true }).limit(1)
      m = any?.[0] || null
    }
  }
  if (!m) return { month: null, entries: [] }
  const { data: entries } = await supabase.from('horoscope_entries').select('*').eq('month', m.month)
  return { month: m, entries: entries || [] }
}

export async function listPublishedMonths() {
  const supabase = await createClient()
  const { data } = await supabase.from('horoscope_months').select('month, title').eq('status', 'published').order('month', { ascending: false })
  return data || []
}
