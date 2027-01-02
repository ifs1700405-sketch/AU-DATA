import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
function pickServiceKey(): string {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (legacy) return legacy
  try { const k = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}'); return String(k.default ?? Object.values(k)[0] ?? '') } catch { return '' }
}
const supabase = createClient(SUPABASE_URL, pickServiceKey())

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

// Aspfiy's docs don't show the response, so look for the field anywhere in it
function find(obj: any, pattern: RegExp): string {
  if (!obj || typeof obj !== 'object') return ''
  for (const [k, v] of Object.entries(obj)) {
    if (pattern.test(k) && (typeof v === 'string' || typeof v === 'number')) return String(v)
  }
  for (const v of Object.values(obj)) {
    const found = find(v, pattern)
    if (found) return found
  }
  return ''
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
    const { data: { user } } = await supabase.auth.getUser(token)
    if (!user) return reply({ ok: false, msg: 'Please log in again' }, 401)

    const { data: p, error } = await supabase.from('profiles')
      .select('full_name, phone, email, aspfiy_account_number').eq('id', user.id).single()
    if (error) throw error
    if (p.aspfiy_account_number) return reply({ ok: true })

    const { data: saved } = await supabase.from('api_secrets').select('value').eq('name', 'ASPFIY_SECRET_KEY').maybeSingle()
    const secret = saved?.value || Deno.env.get('ASPFIY_SECRET_KEY')
    if (!secret) throw new Error('ASPFIY_SECRET_KEY is not set')

    const [firstName, ...rest] = String(p.full_name ?? '').trim().split(/\s+/)
    const phone = String(p.phone ?? '').replace(/\D/g, '').replace(/^234/, '0')
    if (!firstName || !phone) return reply({ ok: false, msg: 'Add your name and phone number to your profile' }, 400)

    const res = await fetch('https://api-v1.aspfiy.com/reserve-paga/', {
      method: 'POST',
      headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: p.email || user.email,
        reference: user.id,
        firstName,
        lastName: rest.join(' ') || firstName,
        phone,
        webhookUrl: `${SUPABASE_URL}/functions/v1/aspfiy-webhook`,
      }),
    })
    const text = await res.text()
    let body: any = {}
    try { body = JSON.parse(text) } catch { /* not JSON */ }

    const number = find(body, /^account_?(number|no)$/i)
    if (!res.ok || !number) {
      console.log('Aspfiy response:', res.status, text)
      return reply({ ok: false, msg: 'Could not create the account. Please try again later.' }, 502)
    }

    const { error: saveError } = await supabase.from('profiles').update({
      aspfiy_account_number: number,
      aspfiy_bank_name: find(body, /^bank_?name$/i) || 'Paga',
      aspfiy_account_name: find(body, /^account_?name$/i),
    }).eq('id', user.id)
    if (saveError) throw saveError
    return reply({ ok: true })
  } catch (e) {
    console.log('aspfiy-account error:', (e as Error).message)
    return reply({ ok: false, msg: 'Something went wrong' }, 500)
  }
})
