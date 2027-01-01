import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import ProvocariApp from '@/components/provocari/ProvocariApp'
import { range } from '@/lib/provocari'

// Linkul de invitație: /provocari/<cod>
const getInvite = cache(async cod => {
  if (!/^[a-f0-9]{12}$/.test(cod)) return null
  try {
    const supabase = await createClient()
    const { data } = await supabase.rpc('prov_preview', { p_code: cod })
    return data
  } catch { return null }
})

export async function generateMetadata({ params }) {
  const invite = await getInvite((await params).cod)
  const robots = { index: false }
  if (!invite) return { robots }
  const title = `${invite.name} — hai în provocare!`
  const description = `${range(invite.start, invite.days)}. Bifezi în fiecare zi și vă încurajați una pe alta.`
  return { title, description, robots, openGraph: { title, description, siteName: 'Moms4Moms', locale: 'ro_RO', images: [{ url: '/provocari/icon-512.png', width: 512, height: 512 }] } }
}

export default async function Page({ params }) {
  const { cod } = await params
  return <ProvocariApp invite={{ code: cod, data: await getInvite(cod) }} />
}
