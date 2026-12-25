import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { Plus, KeyRound, Loader2 } from 'lucide-react'
import { callApi } from '../services/api'
import { Empty, Skeleton, money } from '../components/ui'

const card = 'rounded-2xl border border-navy-100 bg-white p-4 shadow-sm'
const panel = 'rounded-2xl border border-navy-100 bg-navy-50/70 p-4'
const muted = 'text-xs text-navy-500'
const softBtn = 'rounded-lg border border-navy-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 transition hover:bg-navy-50 active:scale-95'

const Switch = ({ on, onClick, label }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={onClick}
    className={`relative h-6 w-11 shrink-0 rounded-full border-0 transition ${on ? 'bg-emerald-500' : 'bg-navy-200'}`}>
    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} />
  </button>
)

const ApiCustomersPanel = () => {
  const [clients, setClients] = useState(null)
  const [email, setEmail] = useState('')
  const [limit, setLimit] = useState('200000')
  const [busy, setBusy] = useState(false)

  const load = async () => {
    const r = await callApi('admin_api_list').catch(() => null)
    setClients(r?.clients || [])
    if (!r?.clients) toast.error('Could not load. Make sure setup_api.sql has been run and the new sif-api is deployed.')
  }
  useEffect(() => { load() }, [])

  const save = async (payload, okMsg) => {
    setBusy(true)
    const r = await callApi('admin_api_set', payload).catch(() => null)
    setBusy(false)
    if (!r?.ok) { toast.error(r?.msg || 'Could not save'); return false }
    toast.success(okMsg)
    load()
    return true
  }

  const add = async () => {
    if (!email.trim()) { toast.error("Enter the customer's email"); return }
    if (await save({ email: email.trim(), is_enabled: true, daily_limit: Number(limit) || 0 }, 'API access switched on. They can now make their key in the app (Profile → Developer API).')) setEmail('')
  }

  const editLimit = (c) => {
    const v = window.prompt(`Daily spending limit for ${c.name || c.email} (₦)`, String(c.daily_limit))
    if (v === null) return
    save({ user_id: c.user_id, daily_limit: Number(v) }, 'Limit saved')
  }

  const resetKey = (c) => {
    if (!window.confirm(`Cancel the key of ${c.name || c.email}? Their app stops working until they make a new one.`)) return
    save({ user_id: c.user_id, revoke_key: true }, 'Key cancelled')
  }

  return (
    <>
      <div className={`${panel} mb-4`}>
        <p className="mb-1 flex items-center gap-2 text-sm font-bold text-navy-900"><Plus size={16} /> Give someone API access</p>
        <p className={`${muted} mb-3`}>They must already have a SIF account. After this, they make their own key in the app: Profile → Developer API.</p>
        <div className="input-group">
          <label>Their account email</label>
          <input type="email" placeholder="customer@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="input-group">
          <label>Daily spending limit (₦)</label>
          <input type="number" value={limit} onChange={(e) => setLimit(e.target.value)} />
        </div>
        <button className="btn-primary" disabled={busy} onClick={add}>{busy ? <Loader2 size={16} className="animate-spin" /> : 'Switch on API access'}</button>
      </div>

      {clients === null ? (
        <div className="space-y-2"><Skeleton className="h-24 w-full" /><Skeleton className="h-24 w-full" /></div>
      ) : clients.length === 0 ? (
        <Empty title="No API customers yet" text="Add someone above" />
      ) : (
        <div className="space-y-2">
          {clients.map((c) => (
            <div key={c.user_id} className={`${card} ${!c.is_enabled ? 'bg-navy-50/60' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <div className={`min-w-0 ${!c.is_enabled ? 'opacity-60' : ''}`}>
                  <p className="text-[13px] font-semibold text-navy-900">{c.name || 'Unnamed'}</p>
                  <p className="truncate text-[11px] text-navy-500">{c.email} · {c.phone}</p>
                  <p className="mt-1 text-xs text-navy-600">Wallet {money(c.balance)}</p>
                  <p className="text-xs text-navy-600">Last 24h: {money(c.spent_24h)} of {money(c.daily_limit)}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-navy-400">
                    <KeyRound size={11} /> {c.has_key ? `Key …${c.key_hint}` : 'No key made yet'}
                    {c.last_used_at ? ` · used ${new Date(c.last_used_at).toLocaleString()}` : ''}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <Switch on={c.is_enabled} label="API access" onClick={() => !busy && save({ user_id: c.user_id, is_enabled: !c.is_enabled }, c.is_enabled ? 'API access switched off' : 'API access switched on')} />
                  <span className={`text-[10px] font-bold ${c.is_enabled ? 'text-emerald-700' : 'text-red-700'}`}>{c.is_enabled ? 'ON' : 'OFF'}</span>
                </div>
              </div>
              <div className="mt-3 flex gap-1.5">
                <button className={softBtn} disabled={busy} onClick={() => editLimit(c)}>Change limit</button>
                {c.has_key && <button className={softBtn} disabled={busy} onClick={() => resetKey(c)}>Cancel key</button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

export default ApiCustomersPanel