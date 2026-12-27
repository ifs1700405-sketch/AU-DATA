import { useState, useEffect } from 'react'
import { supabase } from '../services/supabase'
import toast from 'react-hot-toast'
import { Plus, Pencil, Power, Repeat, KeyRound, ChevronDown, ChevronUp, Save, TriangleAlert } from 'lucide-react'

const SIF_API = 'https://jsbeuqdwmokmcxywdjzn.supabase.co/functions/v1/sif-api'

// API keys are saved through the server function, never read or written from the browser
const callAdmin = async (action, data) => {
  const { data: { session } } = await supabase.auth.getSession()
  const res = await fetch(SIF_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
    body: JSON.stringify({ action, data }),
  })
  return res.json()
}

const NETWORKS = ['MTN', 'Airtel', 'Glo', '9mobile']

const DEFAULT_BODY = `{
  "network": "{network_id}",
  "mobile_number": "{phone}",
  "plan": "{plan_id}",
  "Ported_number": true
}`

const emptyForm = () => ({
  id: null,
  name: '',
  api_url: '',
  api_key: '',
  has_key: false,
  auth_header: 'Authorization',
  auth_prefix: 'Token ',
  phone_format: 'local',
  net: { MTN: '1', Airtel: '4', Glo: '2', '9mobile': '3' },
  body_template: DEFAULT_BODY,
  status_path: 'Status',
  success_values: 'successful,success,completed',
  pending_values: 'pending,processing,queued',
  failed_values: 'failed,fail,error,refunded',
  is_active: true,
  is_backup: false,
  priority: '100',
  advanced: false,
})

const formFromProvider = (p) => {
  const net = { MTN: '', Airtel: '', Glo: '', '9mobile': '' }
  Object.entries(p.network_map || {}).forEach(([k, v]) => {
    const match = NETWORKS.find((n) => n.toLowerCase() === k.toLowerCase())
    if (match) net[match] = String(v)
  })
  return {
    ...emptyForm(),
    id: p.id,
    name: p.name || '',
    api_url: p.api_url || '',
    has_key: !!p.has_key,
    auth_header: p.auth_header || 'Authorization',
    auth_prefix: p.auth_prefix ?? 'Token ',
    phone_format: p.phone_format || 'local',
    net,
    body_template: JSON.stringify(p.body_template || JSON.parse(DEFAULT_BODY), null, 2),
    status_path: p.status_path || 'Status',
    success_values: p.success_values || 'successful,success,completed',
    pending_values: p.pending_values || 'pending,processing,queued',
    failed_values: p.failed_values || 'failed,fail,error,refunded',
    is_active: p.is_active !== false,
    is_backup: !!p.is_backup,
    priority: String(p.priority ?? 100),
  }
}

const toPayload = (f) => {
  const network_map = {}
  NETWORKS.forEach((n) => {
    const v = String(f.net[n] ?? '').trim()
    if (v !== '') network_map[n] = /^\d+$/.test(v) ? Number(v) : v
  })
  return {
    id: f.id,
    name: f.name,
    api_url: f.api_url,
    api_key: f.api_key,
    auth_header: f.auth_header,
    auth_prefix: f.auth_prefix,
    phone_format: f.phone_format,
    network_map,
    body_template: f.body_template,
    status_path: f.status_path,
    success_values: f.success_values,
    pending_values: f.pending_values,
    failed_values: f.failed_values,
    is_active: f.is_active,
    is_backup: f.is_backup,
    priority: f.priority,
  }
}

const card = 'rounded-2xl border border-navy-100 bg-white p-4 shadow-sm'
const panel = 'rounded-2xl border border-navy-100 bg-navy-50/70 p-4'
const h3 = 'text-sm font-bold text-navy-900'
const small = 'text-[11px] text-navy-500'
const softBtn = 'rounded-lg border border-navy-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 transition hover:bg-navy-50 active:scale-95'
const chip = (on) => `rounded-full px-2.5 py-0.5 text-[10px] font-bold ${on ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`
const checkRow = 'mb-2 flex items-center gap-2.5 text-xs text-navy-900'

const ProvidersPanel = ({ plans = [], onChanged }) => {
  const [list, setList] = useState([])
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)

  // Plan ID mapping
  const [mapProviderId, setMapProviderId] = useState('')
  const [mapValues, setMapValues] = useState({})
  const [mapOriginal, setMapOriginal] = useState({})
  const [mapSaving, setMapSaving] = useState(false)

  const load = async () => {
    const res = await callAdmin('admin_list_providers')
    if (res.providers) setList(res.providers)
    else if (res.error) toast.error(res.error)
  }

  // SMEPlug is built in. An old "SMEPlug" row may exist in the table; it only carries the backup setting.
  const isSme = (p) => String(p.name || '').trim().toLowerCase() === 'smeplug'
  const smeRow = list.find(isSme)
  const customList = list.filter((p) => !isSme(p))
  const smeIsBackup = !!smeRow?.is_backup

  const toggleSmeBackup = async () => {
    const res = await callAdmin('admin_set_smeplug', { is_backup: !smeIsBackup, priority: smeRow?.priority ?? 100 })
    if (res.ok) { toast.success(!smeIsBackup ? 'SMEPlug is now a backup' : 'SMEPlug is no longer a backup'); await load(); onChanged && onChanged() }
    else toast.error(res.error || 'Could not update SMEPlug')
  }

  useEffect(() => { load() }, [])

  const loadMapping = async (providerId) => {
    setMapProviderId(providerId)
    if (!providerId) { setMapValues({}); setMapOriginal({}); return }
    const { data } = await supabase
      .from('plan_provider_ids')
      .select('plan_id, provider_plan_id')
      .eq('provider_id', providerId)
    const m = {}
    ;(data || []).forEach((r) => { m[r.plan_id] = r.provider_plan_id })
    setMapValues(m)
    setMapOriginal(m)
  }

  const saveProvider = async (f) => {
    setSaving(true)
    const res = await callAdmin('admin_save_provider', toPayload(f))
    setSaving(false)
    if (res.ok) {
      toast.success(f.id ? 'Provider updated!' : 'Provider added!')
      setForm(null)
      await load()
      onChanged && onChanged()
    } else {
      toast.error(res.error || 'Could not save provider')
    }
  }

  const quickToggle = async (p, field) => {
    const f = { ...formFromProvider(p), [field]: !p[field] }
    const res = await callAdmin('admin_save_provider', toPayload(f))
    if (res.ok) { await load(); onChanged && onChanged() }
    else toast.error(res.error || 'Could not update')
  }

  const saveMapping = async () => {
    setMapSaving(true)
    const upserts = []
    const deletes = []
    plans.forEach((pl) => {
      const now = String(mapValues[pl.id] ?? '').trim()
      const before = String(mapOriginal[pl.id] ?? '').trim()
      if (now === before) return
      if (now) upserts.push({ plan_id: pl.id, provider_id: mapProviderId, provider_plan_id: now })
      else deletes.push(pl.id)
    })
    let failed = false
    if (upserts.length) {
      const { error } = await supabase.from('plan_provider_ids').upsert(upserts, { onConflict: 'plan_id,provider_id' })
      if (error) failed = true
    }
    if (deletes.length) {
      const { error } = await supabase.from('plan_provider_ids').delete().eq('provider_id', mapProviderId).in('plan_id', deletes)
      if (error) failed = true
    }
    setMapSaving(false)
    if (failed) toast.error('Could not save some plan IDs')
    else { toast.success('Plan IDs saved!'); loadMapping(mapProviderId) }
  }

  const setF = (patch) => setForm({ ...form, ...patch })
  const input = (label, key, placeholder, type = 'text') => (
    <div className="input-group">
      <label>{label}</label>
      <input type={type} placeholder={placeholder} value={form[key]} onChange={(e) => setF({ [key]: e.target.value })} />
    </div>
  )

  const mapProvider = list.find((p) => p.id === mapProviderId)
  const dirty = plans.some((pl) => String(mapValues[pl.id] ?? '').trim() !== String(mapOriginal[pl.id] ?? '').trim())

  return (
    <>
      {/* ── Add / edit form ── */}
      {form ? (
        <div className={`${panel} mb-6`}>
          <h3 className={`${h3} mb-4 flex items-center gap-2`}>
            {form.id ? <><Pencil size={15} /> Edit {form.name}</> : <><Plus size={16} /> Add new provider</>}
          </h3>

          {input('Provider name', 'name', 'e.g. Ridamsub')}
          {input('API URL (the "buy data" address)', 'api_url', 'https://vendor.com/api/data/')}
          <div className="input-group">
            <label>API key {form.has_key && <span className="font-normal text-navy-400">(saved — leave blank to keep it)</span>}</label>
            <input type="password" autoComplete="off" placeholder={form.has_key ? '••••••••' : "Vendor's API key / token"} value={form.api_key} onChange={(e) => setF({ api_key: e.target.value })} />
          </div>

          <p className="mb-2 text-xs font-semibold text-navy-700">Network IDs at this vendor <span className="font-normal text-navy-400">(leave blank for networks they don't sell)</span></p>
          <div className="grid grid-cols-2 gap-x-3">
            {NETWORKS.map((n) => (
              <div className="input-group" key={n}>
                <label>{n}</label>
                <input type="text" value={form.net[n]} onChange={(e) => setF({ net: { ...form.net, [n]: e.target.value } })} />
              </div>
            ))}
          </div>

          <label className={checkRow}>
            <input type="checkbox" className="h-4 w-4 accent-navy-900" checked={form.is_backup} onChange={(e) => setF({ is_backup: e.target.checked })} />
            Use as backup — try this vendor if another one clearly fails
          </label>
          <label className={`${checkRow} mb-4`}>
            <input type="checkbox" className="h-4 w-4 accent-navy-900" checked={form.is_active} onChange={(e) => setF({ is_active: e.target.checked })} />
            Active
          </label>

          <button type="button" onClick={() => setF({ advanced: !form.advanced })} className={`${softBtn} mb-4 flex items-center gap-1.5`}>
            {form.advanced ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            Advanced (only if this vendor is different)
          </button>

          {form.advanced && (
            <>
              {input('Key header name', 'auth_header', 'Authorization')}
              {input('Key prefix ("Token " or "Bearer ", blank for none)', 'auth_prefix', 'Token ')}
              <div className="input-group">
                <label>Phone number format</label>
                <select value={form.phone_format} onChange={(e) => setF({ phone_format: e.target.value })}>
                  <option value="local">08012345678</option>
                  <option value="international">2348012345678</option>
                </select>
              </div>
              <div className="input-group">
                <label>Request body (JSON)</label>
                <textarea
                  rows={8}
                  value={form.body_template}
                  onChange={(e) => setF({ body_template: e.target.value })}
                  className="w-full rounded-xl border border-navy-200 bg-white p-3 font-mono text-xs text-navy-900 outline-none focus:border-navy-900 focus:ring-4 focus:ring-navy-900/10"
                />
                <p className={`${small} mt-1.5`}>Placeholders: {'{network_id}'} {'{plan_id}'} {'{phone}'} {'{reference}'} {'{network}'}</p>
              </div>
              {input('Where is the status in the reply?', 'status_path', 'Status  (or data.status)')}
              {input('Words that mean SUCCESS', 'success_values', 'successful,success')}
              {input('Words that mean PENDING', 'pending_values', 'pending,processing')}
              {input('Words that mean FAILED', 'failed_values', 'failed,error')}
              {input('Backup order (lower tries first)', 'priority', '100', 'number')}
            </>
          )}

          <div className="mt-2 flex gap-2">
            <button disabled={saving} onClick={() => saveProvider(form)} className="flex flex-1 items-center justify-center gap-2 rounded-xl border-0 bg-navy-900 py-3.5 text-sm font-semibold text-white shadow-lg shadow-navy-900/20 transition hover:bg-navy-800 active:scale-[0.99] disabled:opacity-60">
              <Save size={16} /> {saving ? 'Saving…' : 'Save provider'}
            </button>
            <button onClick={() => setForm(null)} className="flex-1 rounded-xl border border-navy-200 bg-white py-3.5 text-sm font-semibold text-navy-900 transition hover:bg-navy-50">Cancel</button>
          </div>
        </div>
      ) : (
        <button onClick={() => setForm(emptyForm())} className="mb-6 flex w-full items-center justify-center gap-2 rounded-xl border-0 bg-navy-900 py-3.5 text-sm font-semibold text-white shadow-lg shadow-navy-900/20 transition hover:bg-navy-800 active:scale-[0.99]">
          <Plus size={17} /> Add new provider
        </button>
      )}

      {/* ── Provider list ── */}
      <h3 className={`${h3} mb-3`}>All providers</h3>
      <div className="mb-6 space-y-2">
        <div className={card}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[13px] font-semibold text-navy-900">SMEPlug</p>
              <p className={small}>Built in · its key is managed in Settings → API keys</p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className={chip(true)}>Built-in</span>
              {smeIsBackup && <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-700">Backup</span>}
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className={`${softBtn} flex items-center gap-1.5`} onClick={toggleSmeBackup}>
              <Repeat size={12} /> {smeIsBackup ? 'Not a backup' : 'Make backup'}
            </button>
          </div>
          {smeIsBackup && <p className={`${small} mt-2`}>Used only when another provider clearly fails, and only for plans that have a SMEPlug Plan ID.</p>}
        </div>

        {customList.map((p) => (
          <div key={p.id} className={card}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-navy-900">{p.name}</p>
                <p className={`${small} break-all`}>{p.api_url}</p>
                <p className={`${small} mt-1 flex items-center gap-1`}>
                  {p.has_key ? <><KeyRound size={12} /> Key saved</> : <span className="flex items-center gap-1 text-amber-700"><TriangleAlert size={12} /> No key saved</span>}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className={chip(p.is_active)}>{p.is_active ? 'Active' : 'Inactive'}</span>
                {p.is_backup && <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-700">Backup</span>}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button className={`${softBtn} flex items-center gap-1.5`} onClick={() => setForm(formFromProvider(p))}><Pencil size={12} /> Edit</button>
              <button className={`${softBtn} flex items-center gap-1.5`} onClick={() => quickToggle(p, 'is_active')}><Power size={12} /> {p.is_active ? 'Switch off' : 'Switch on'}</button>
              <button className={`${softBtn} flex items-center gap-1.5`} onClick={() => quickToggle(p, 'is_backup')}><Repeat size={12} /> {p.is_backup ? 'Not a backup' : 'Make backup'}</button>
            </div>
          </div>
        ))}
      </div>

      {/* ── Plan IDs per provider ── */}
      <div className={`${panel} mb-6`}>
        <h3 className={`${h3} mb-1`}>Plan IDs</h3>
        <p className={`${small} mb-4`}>
          Each vendor has its own ID for the same plan. Pick a vendor and enter the ID for every plan you want it to deliver
          (as the main provider or as a backup). SMEPlug IDs are still set on the plan itself.
        </p>
        <div className="input-group">
          <label>Provider</label>
          <select value={mapProviderId} onChange={(e) => loadMapping(e.target.value)}>
            <option value="">Select a provider…</option>
            {customList.map((p) => (<option key={p.id} value={p.id}>{p.name}</option>))}
          </select>
        </div>

        {mapProvider && (
          <>
            <div className="divide-y divide-navy-100">
              {plans.map((pl) => (
                <div key={pl.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-navy-900">{pl.plan_name}</p>
                    <p className={small}>{pl.network} · ₦{parseFloat(pl.selling_price || 0).toLocaleString()}</p>
                  </div>
                  <input
                    type="text"
                    placeholder="Plan ID"
                    value={mapValues[pl.id] ?? ''}
                    onChange={(e) => setMapValues({ ...mapValues, [pl.id]: e.target.value })}
                    className="w-24 rounded-lg border border-navy-200 bg-white px-3 py-2 text-xs text-navy-900 outline-none focus:border-navy-900 focus:ring-4 focus:ring-navy-900/10"
                  />
                </div>
              ))}
            </div>
            <button
              disabled={mapSaving || !dirty}
              onClick={saveMapping}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border-0 bg-navy-900 py-3.5 text-sm font-semibold text-white shadow-lg shadow-navy-900/20 transition hover:bg-navy-800 active:scale-[0.99] disabled:opacity-50"
            >
              <Save size={16} /> {mapSaving ? 'Saving…' : dirty ? 'Save plan IDs' : 'No changes'}
            </button>
          </>
        )}
      </div>
    </>
  )
}

export default ProvidersPanel