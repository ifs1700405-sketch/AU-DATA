import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { createHash } from 'node:crypto'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
function pickServiceKey(): string {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (legacy) return legacy
  try { const k = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}'); return String(k.default ?? Object.values(k)[0] ?? '') } catch { return '' }
}
const supabase = createClient(SUPABASE_URL, pickServiceKey())

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' }, status })

// Saved in Admin → Settings → API keys as ASPFIY_SECRET_KEY, or as a server secret
async function getSecret(name: string): Promise<string> {
  try {
    const { data } = await supabase.from('api_secrets').select('value').eq('name', name).maybeSingle()
    if (data?.value) return String(data.value)
  } catch (e) {
    console.error('getSecret lookup failed, using server secret:', (e as Error).message)
  }
  return Deno.env.get(name) ?? ''
}

// Compares without stopping at the first different character
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

// Aspfiy sends x-wiaxy-signature = MD5(secret key)
async function verifySignature(header: string | null): Promise<boolean> {
  if (!header) return false
  const secret = await getSecret('ASPFIY_SECRET_KEY')
  if (!secret) {
    console.log('❌ No Aspfiy secret key set')
    return false
  }
  const expected = createHash('md5').update(secret).digest('hex')
  return safeEqual(expected, header.trim().toLowerCase())
}

// By the reference we gave Aspfiy (the profile id), then by the reserved account number
async function findProfile(merchantReference: string, accountNumber: string) {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(merchantReference)
  if (isUuid) {
    const { data, error } = await supabase.from('profiles').select('id').eq('id', merchantReference).maybeSingle()
    if (error) throw error
    if (data) return data
  }
  if (accountNumber) {
    const { data, error } = await supabase.from('profiles').select('id').eq('aspfiy_account_number', accountNumber).maybeSingle()
    if (error) throw error
    if (data) return data
  }
  return null
}

serve(async (req) => {
  if (req.method !== 'POST') return reply({ error: 'method not allowed' }, 405)

  try {
    if (!(await verifySignature(req.headers.get('x-wiaxy-signature')))) {
      console.log('⚠️ Invalid signature — request rejected')
      return reply({ error: 'invalid signature' }, 401)
    }

    const payload = await req.json()
    const data = payload.data ?? {}

    // Aspfiy's docs spell the event two ways, so accept both
    const isPayment =
      ['PAYMENT_NOTIFICATION', 'PAYMENT_NOTIFIFICATION'].includes(payload.event) &&
      data.type === 'RESERVED_ACCOUNT_TRANSACTION'
    if (!isPayment) {
      console.log('ℹ️ Ignored event:', payload.event, data.type)
      return reply({ received: true })
    }

    const transactionId = String(data.reference ?? '').trim()
    if (!transactionId) {
      console.log('⚠️ Payment without reference — skipped, check Aspfiy dashboard')
      return reply({ received: true })
    }

    // Your pricing rule, unchanged: 0.5% fee, minimum ₦50
    const grossAmount = Math.round(Number(data.amount) * 100) / 100
    if (!Number.isFinite(grossAmount) || grossAmount <= 0) {
      console.log('⚠️ Invalid amount — skipped. Reference:', transactionId)
      return reply({ received: true })
    }
    const percentFee = Math.round(grossAmount * 0.005 * 100) / 100
    const fee = Math.max(percentFee, 50)
    const amount = Math.round((grossAmount - fee) * 100) / 100
    if (amount <= 0) {
      console.log('⚠️ Amount does not cover the fee — skipped. Reference:', transactionId)
      return reply({ received: true })
    }

    const profile = await findProfile(
      String(data.merchant_reference ?? '').trim(),
      String(data.account?.account_number ?? '').trim(),
    )
    if (!profile) {
      console.log('⚠️ No user found — credit manually. Reference:', transactionId)
      return reply({ received: true })
    }

    // Record first: the unique reference stops a repeat from crediting twice
    const { error: txError } = await supabase.from('transactions').insert({
      user_id: profile.id,
      type: 'wallet_funding',
      amount,
      status: 'success',
      reference: transactionId,
      description: `Wallet funded via virtual account - ₦${amount.toLocaleString()}`,
    })
    if (txError) {
      if ((txError as any).code === '23505' || /duplicate|unique/i.test(txError.message)) {
        return reply({ received: true })
      }
      console.log('❌ Could not record payment:', txError.message)
      return reply({ error: 'could not record payment' }, 500)
    }

    const { error: creditError } = await supabase.rpc('credit_wallet', { p_user: profile.id, p_amount: amount })
    if (creditError) {
      console.log('❌ Wallet credit failed, undoing the record:', creditError.message)
      await supabase.from('transactions').delete().eq('reference', transactionId).eq('user_id', profile.id)
      return reply({ error: 'wallet credit failed' }, 500)
    }

    console.log(`✅ Credited ₦${amount} to user ${profile.id} | ref ${transactionId}`)
    return reply({ received: true })
  } catch (error) {
    console.log('❌ Webhook error:', (error as Error).message)
    return reply({ error: 'webhook error' }, 500)
  }
})
