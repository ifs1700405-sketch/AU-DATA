import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Copy, KeyRound, MessageCircle, ShieldAlert } from 'lucide-react'
import { callApi } from '../services/api'
import { PageHeader, Card, Skeleton, PrimaryButton } from '../components/ui'
import BottomNav from '../components/BottomNav'
import { useSiteSettings, whatsappLink } from '../services/siteSettings'

const BASE = `${window.location.origin}/api/v1`

const Code = ({ children }) => (
  <pre className="mt-2 overflow-x-auto rounded-xl bg-navy-950 p-3 text-[11px] leading-relaxed text-navy-100">{children}</pre>
)

const copy = async (text) => {
  try { await navigator.clipboard.writeText(text); toast.success('Copied') } catch { toast.error('Could not copy. Select it and copy by hand.') }
}

const DeveloperAPI = () => {
  const navigate = useNavigate()
  const { settings } = useSiteSettings()
  const [info, setInfo] = useState(null)
  const [newKey, setNewKey] = useState('')
  const [busy, setBusy] = useState(false)
  const [net, setNet] = useState('All')

  const load = async () => setInfo(await callApi('api_info').catch(() => ({ enabled: false })))
  useEffect(() => { load() }, [])

  const makeKey = async () => {
    if (info?.has_key && !window.confirm('Your current key will stop working straight away. Create a new one?')) return
    setBusy(true)
    const res = await callApi('api_generate_key').catch(() => null)
    setBusy(false)
    if (!res?.ok) { toast.error(res?.msg || 'Could not create a key'); return }
    setNewKey(res.key)
    load()
  }

  return (
    <div className="mx-auto min-h-screen w-full max-w-[420px] bg-white pb-28">
      <PageHeader title="Developer API" onBack={() => navigate('/profile')} />

      <div className="space-y-4 px-5 py-5">
        {!info ? (
          <Skeleton className="h-40 w-full" />
        ) : !info.enabled ? (
          <Card>
            <div className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-navy-50 text-navy-700"><KeyRound size={20} /></div>
            <p className="text-[15px] font-bold text-navy-900">Connect your own app to us</p>
            <p className="mt-1 text-[13px] leading-relaxed text-navy-500">
              Resell data and airtime from your own website or app, using your wallet. API access is switched on by our team. Message us and we will set you up.
            </p>
            <a
              href={whatsappLink(settings.support_whatsapp, 'Hi A.U. Data Sub, I want API access for my account.')}
              target="_blank" rel="noreferrer"
              className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white no-underline"
            ><MessageCircle size={16} /> Request API access</a>
          </Card>
        ) : (
          <>
            <Card>
              <p className="text-[15px] font-bold text-navy-900">Your API key</p>
              <p className="mt-1 text-[12px] text-navy-500">
                {info.has_key ? <>Current key ends in <b className="text-navy-900">…{info.hint}</b>.{info.last_used_at ? ` Last used ${new Date(info.last_used_at).toLocaleString()}.` : ' Not used yet.'}</> : 'You have not made a key yet.'}
                {' '}Daily spending limit: <b className="text-navy-900">₦{Number(info.daily_limit || 0).toLocaleString()}</b>.
              </p>

              {newKey && (
                <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <p className="flex items-center gap-1.5 text-[12px] font-bold text-amber-800"><ShieldAlert size={14} /> Copy it now. It is shown only once.</p>
                  <p className="mt-2 break-all rounded-lg bg-white p-2.5 font-mono text-[12px] text-navy-900">{newKey}</p>
                  <button onClick={() => copy(newKey)} className="mt-2 flex items-center gap-1.5 rounded-lg border border-navy-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900"><Copy size={13} /> Copy key</button>
                </div>
              )}

              <div className="mt-4">
                <PrimaryButton onClick={makeKey} loading={busy} loadingText="Creating...">{info.has_key ? 'Create a new key' : 'Create my key'}</PrimaryButton>
              </div>
              <p className="mt-2 text-[11px] text-navy-400">Keep your key secret. Anyone with it can spend your wallet. If it leaks, create a new one.</p>
            </Card>

            <Card>
              <p className="text-[15px] font-bold text-navy-900">How to use it</p>
              <p className="mt-1 text-[12px] text-navy-500">Send your key in the <b>Authorization</b> header on every request. Base address:</p>
              <Code>{BASE}</Code>

              <p className="mt-4 text-[13px] font-semibold text-navy-900">1. Check your balance</p>
              <Code>{`GET ${BASE}/balance
Authorization: Token YOUR_KEY`}</Code>

              <p className="mt-4 text-[13px] font-semibold text-navy-900">2. See plans and prices</p>
              <Code>{`GET ${BASE}/plans?network=MTN
Authorization: Token YOUR_KEY`}</Code>
              <p className="mt-1 text-[11px] text-navy-400">Each plan has a <b>plan_id</b> (a number) and the <b>price</b> you pay.</p>

              <p className="mt-4 text-[13px] font-semibold text-navy-900">3. Buy data</p>
              <Code>{`POST ${BASE}/data
Authorization: Token YOUR_KEY

{ "plan_id": 1,
  "phone": "08012345678",
  "reference": "YOUR-UNIQUE-ID-123" }`}</Code>

              <p className="mt-4 text-[13px] font-semibold text-navy-900">4. Buy airtime</p>
              <Code>{`POST ${BASE}/airtime
Authorization: Token YOUR_KEY

{ "network": "MTN",
  "phone": "08012345678",
  "amount": 100,
  "reference": "YOUR-UNIQUE-ID-124" }`}</Code>

              <p className="mt-4 text-[13px] font-semibold text-navy-900">5. Check an order</p>
              <Code>{`GET ${BASE}/order?reference=YOUR-UNIQUE-ID-123
Authorization: Token YOUR_KEY`}</Code>
            </Card>

            <Card>
              <p className="text-[15px] font-bold text-navy-900">Price list</p>
              <p className="mt-1 text-[12px] text-navy-500">Use the <b>Plan ID</b> number as <b>plan_id</b> in your <b>/data</b> request. Prices are what you pay.</p>
              <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1">
                {['All', ...Array.from(new Set((info.plans || []).map((p) => p.network)))].map((n) => (
                  <button key={n} onClick={() => setNet(n)}
                    className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${net === n ? 'border-navy-900 bg-navy-900 text-white' : 'border-navy-200 bg-white text-navy-700'}`}>{n}</button>
                ))}
              </div>
              {(info.plans || []).length === 0 ? (
                <p className="mt-3 text-[12px] text-navy-400">No plans are available right now.</p>
              ) : (
                <div className="mt-3 divide-y divide-navy-100">
                  {(info.plans || []).filter((p) => net === 'All' || p.network === net).map((p) => (
                    <div key={p.plan_id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-navy-900">{p.network} {p.name}{p.type ? <span className="ml-1.5 rounded-md bg-navy-100 px-1.5 py-0.5 text-[10px] font-bold text-navy-700">{p.type}</span> : null}</p>
                        <p className="text-[11px] text-navy-500">{p.validity}</p>
                        <button onClick={() => copy(String(p.plan_id))} className="mt-1 rounded-md border-0 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">Plan ID: {p.plan_id}</button>
                      </div>
                      <p className="shrink-0 text-[13px] font-bold text-navy-900">₦{Number(p.price).toLocaleString()}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card>
              <p className="text-[15px] font-bold text-navy-900">What the replies mean</p>
              <div className="mt-2 space-y-2 text-[12px] text-navy-600">
                <p><b className="text-emerald-700">successful</b>: delivered.</p>
                <p><b className="text-amber-700">pending</b>: still being delivered. Do not send it again. Check <b>/order</b> until it changes.</p>
                <p><b className="text-red-700">failed</b>: not delivered, and you were not charged.</p>
              </div>
              <p className="mt-3 text-[12px] text-navy-500">
                Every order needs its own <b>reference</b> (6 to 64 letters, numbers, - or _). If your connection drops, send the same reference again: you are never charged twice for one reference.
              </p>
            </Card>
          </>
        )}
      </div>

      <BottomNav />
    </div>
  )
}

export default DeveloperAPI