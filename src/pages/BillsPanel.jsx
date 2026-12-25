import { useState, useEffect } from 'react'
import { Tv, Zap, Plus, Trash2, Save, Loader2, Settings2, Power } from 'lucide-react'
import toast from 'react-hot-toast'
import { supabase } from '../services/supabase'
import { callApi } from '../services/api'
import { loadSettings } from '../services/siteSettings'
import { money } from '../components/ui'

const input = 'w-full rounded-xl border border-navy-200 bg-white px-3 py-2.5 text-sm text-navy-900 outline-none transition placeholder:text-navy-300 focus:border-navy-900 focus:ring-4 focus:ring-navy-900/10'
const lbl = 'mb-1 block text-[12px] font-medium text-navy-600'
const box = 'rounded-xl border border-navy-100 bg-white p-3.5'
const PROVIDERS = ['DSTV', 'GOTV', 'StarTimes']

const CONFIG_TEMPLATE = {
  auth_header: 'Authorization',
  auth_prefix: 'Token ',
  cable_service_ids: { DSTV: '', GOTV: '', StarTimes: '' },
  disco_ids: Object.fromEntries(['Ikeja Electric', 'Eko Electric', 'Abuja Electric', 'Kano Electric', 'Enugu Electric', 'Port Harcourt Electric', 'Ibadan Electric', 'Kaduna Electric', 'Jos Electric', 'Yola Electric', 'Benin Electric'].map((d) => [d, ''])),
  cable_validate: { url: '', method: 'GET', query: { iuc: '{iuc}', cable: '{service_id}' }, name_path: '' },
  cable_buy: { url: '', body: { cable: '{service_id}', iuc: '{iuc}', plan: '{plan_id}', phone: '{phone}', reference: '{reference}' }, status_path: 'Status', success_values: 'successful,success', pending_values: 'pending,processing', failed_values: 'failed,fail' },
  electricity_validate: { url: '', method: 'POST', body: { meter: '{meter}', disco: '{disco_id}', meter_type: '{meter_type}' }, name_path: '' },
  electricity_buy: { url: '', body: { meter: '{meter}', disco: '{disco_id}', meter_type: '{meter_type}', amount: '{amount}', phone: '{phone}', reference: '{reference}' }, status_path: 'Status', token_path: '', success_values: 'successful,success', pending_values: 'pending,processing', failed_values: 'failed,fail' },
}

// Ridamsub starting setup
const RIDAMSUB_TEMPLATE = {
  "auth_header": "Authorization",
  "auth_prefix": "Token ",
  "meter_type_ids": { "prepaid": "1", "postpaid": "2" },
  "cable_service_ids": { "DSTV": "2", "GOTV": "1", "StarTimes": "3" },
  "disco_ids": {
    "Ikeja Electric": "1",
    "Eko Electric": "2",
    "Abuja Electric": "3",
    "Kano Electric": "4",
    "Enugu Electric": "5",
    "Port Harcourt Electric": "6",
    "Ibadan Electric": "7",
    "Kaduna Electric": "8",
    "Jos Electric": "9",
    "Yola Electric": "11",
    "Benin Electric": "10"
  },
  "cable_validate": { "url": "", "method": "GET", "query": {}, "name_path": "" },
  "cable_buy": { "url": "", "body": {}, "status_path": "Status" },
  "electricity_validate": { "url": "", "method": "GET", "query": {}, "name_path": "" },
  "electricity_buy": {
    "url": "https://ridamsub.com/api/billpayment/",
    "body": {
      "disco_name": "{disco_id}",
      "amount": "{amount}",
      "meter_number": "{meter}",
      "MeterType": "{meter_type_id}"
    },
    "status_path": "Status",
    "token_path": "",
    "success_values": "successful,success",
    "pending_values": "pending,processing",
    "failed_values": "failed,fail"
  }
}

const BillsPanel = () => {
  const [s, setS] = useState(null)
  const [fee, setFee] = useState('')
  const [min, setMin] = useState('')
  const [plans, setPlans] = useState([])
  const [np, setNp] = useState({ provider: 'DSTV', plan_name: '', vendor_plan_id: '', cost_price: '', selling_price: '' })
  const [cfg, setCfg] = useState(null)
  const [busy, setBusy] = useState('')

  const loadAll = async () => {
    const st = await loadSettings(true)
    setS(st); setFee(st.electricity_fee); setMin(st.electricity_min)
    const { data } = await supabase.from('cable_plans').select('*').order('provider').order('selling_price')
    setPlans(data || [])
    const r = await callApi('admin_get_bills_config').catch(() => null)
    setCfg(r?.config ? JSON.stringify(JSON.parse(r.config), null, 2) : '')
  }
  useEffect(() => { loadAll() }, [])

  const saveSettings = async (settings, okMsg) => {
    const res = await callApi('admin_save_settings', { settings }).catch(() => null)
    if (!res?.ok) { toast.error(res?.msg || 'Could not save. Make sure the services SQL has been run.'); return false }
    toast.success(okMsg)
    setS(await loadSettings(true))
    return true
  }

  const toggle = (key, label) => saveSettings({ [key]: s[key] === 'true' ? 'false' : 'true' }, s[key] === 'true' ? `${label} switched off` : `${label} switched on`)

  const addPlan = async () => {
    if (!np.plan_name || !np.vendor_plan_id || !np.selling_price) { toast.error('Fill in the plan name, vendor plan ID and selling price'); return }
    setBusy('plan')
    const { error } = await supabase.from('cable_plans').insert({
      provider: np.provider, plan_name: np.plan_name.trim(), vendor_plan_id: np.vendor_plan_id.trim(),
      cost_price: parseFloat(np.cost_price) || 0, selling_price: parseFloat(np.selling_price),
    })
    setBusy('')
    if (error) { toast.error('Could not add the plan'); return }
    toast.success('Plan added')
    setNp({ ...np, plan_name: '', vendor_plan_id: '', cost_price: '', selling_price: '' })
    loadAll()
  }

  const togglePlan = async (p) => { await supabase.from('cable_plans').update({ is_active: !p.is_active }).eq('id', p.id); loadAll() }
  const deletePlan = async (p) => {
    if (!window.confirm(`Delete ${p.provider} ${p.plan_name}?`)) return
    await supabase.from('cable_plans').delete().eq('id', p.id)
    loadAll()
  }

  const saveCfg = async () => {
    setBusy('cfg')
    const res = await callApi('admin_save_bills_config', { config: cfg }).catch(() => null)
    setBusy('')
    if (res?.ok) toast.success('Vendor setup saved')
    else toast.error(res?.msg || 'Could not save')
  }

  if (!s) return (
    <div className="rounded-2xl border border-navy-100 bg-navy-50/70 p-4"><div className="flex items-center gap-2 text-xs text-navy-500"><Loader2 size={15} className="animate-spin" /> Loading...</div></div>
  )

  const Switch = ({ on, onClick, icon: Icon, title }) => (
    <button type="button" onClick={onClick} className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-left transition active:scale-[0.99] ${on ? 'border-emerald-200 bg-emerald-50' : 'border-navy-100 bg-white'}`}>
      <span className="flex items-center gap-2.5 text-[13px] font-semibold text-navy-900"><Icon size={17} /> {title}</span>
      <span className={`flex items-center gap-1.5 text-xs font-bold ${on ? 'text-emerald-700' : 'text-navy-400'}`}><Power size={13} /> {on ? 'On' : 'Off'}</span>
    </button>
  )

  return (
    <div className="rounded-2xl border border-navy-100 bg-navy-50/70 p-4">
      <h3 className="mb-1 flex items-center gap-2 text-sm font-bold text-navy-900"><Tv size={16} /> Cable TV &amp; Electricity</h3>
      <p className="mb-4 text-xs text-navy-500">Customers see these services as “Coming soon” until you switch them on. Switch on only after the vendor setup below works.</p>

      <div className="mb-4 space-y-2">
        <Switch on={s.service_cable === 'true'} onClick={() => toggle('service_cable', 'Cable TV')} icon={Tv} title="Cable TV" />
        <Switch on={s.service_electricity === 'true'} onClick={() => toggle('service_electricity', 'Electricity')} icon={Zap} title="Electricity" />
      </div>

      <div className={`${box} mb-4`}>
        <p className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-navy-500"><Zap size={13} /> Electricity charges</p>
        <div className="grid grid-cols-2 gap-3">
          <div><label className={lbl}>Service charge (₦)</label><input className={input} type="number" inputMode="numeric" value={fee} onChange={(e) => setFee(e.target.value)} /></div>
          <div><label className={lbl}>Minimum amount (₦)</label><input className={input} type="number" inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value)} /></div>
        </div>
        <p className="mt-1.5 text-[11px] text-navy-400">The service charge is added on top of what the customer buys. Use 0 for none.</p>
        <button type="button" onClick={() => saveSettings({ electricity_fee: fee || '0', electricity_min: min || '500' }, 'Electricity charges saved')} className="mt-3 flex items-center gap-1.5 rounded-lg border-0 bg-navy-900 px-4 py-2 text-xs font-semibold text-white"><Save size={13} /> Save</button>
      </div>

      <div className={`${box} mb-4`}>
        <p className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-navy-500"><Tv size={13} /> Cable plans</p>
        <div className="mb-3 grid grid-cols-2 gap-2.5">
          <div className="col-span-2">
            <label className={lbl}>Decoder</label>
            <select className={input} value={np.provider} onChange={(e) => setNp({ ...np, provider: e.target.value })}>{PROVIDERS.map((p) => <option key={p}>{p}</option>)}</select>
          </div>
          <div className="col-span-2"><label className={lbl}>Plan name</label><input className={input} placeholder="e.g. DStv Padi" value={np.plan_name} onChange={(e) => setNp({ ...np, plan_name: e.target.value })} /></div>
          <div><label className={lbl}>Vendor plan ID</label><input className={input} placeholder="e.g. 11" value={np.vendor_plan_id} onChange={(e) => setNp({ ...np, vendor_plan_id: e.target.value })} /></div>
          <div><label className={lbl}>Cost price (₦)</label><input className={input} type="number" inputMode="numeric" value={np.cost_price} onChange={(e) => setNp({ ...np, cost_price: e.target.value })} /></div>
          <div className="col-span-2"><label className={lbl}>Selling price (₦)</label><input className={input} type="number" inputMode="numeric" value={np.selling_price} onChange={(e) => setNp({ ...np, selling_price: e.target.value })} /></div>
        </div>
        <button type="button" onClick={addPlan} disabled={busy === 'plan'} className="mb-3 flex w-full items-center justify-center gap-1.5 rounded-xl border-0 bg-navy-900 py-2.5 text-xs font-semibold text-white disabled:opacity-50"><Plus size={14} /> Add plan</button>

        {plans.length === 0 ? (
          <p className="py-2 text-center text-xs text-navy-400">No cable plans yet</p>
        ) : (
          <div className="space-y-2">
            {plans.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-2 rounded-xl bg-navy-50 px-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-navy-900">{p.provider} · {p.plan_name}</p>
                  <p className="text-[11px] text-navy-500">{money(p.selling_price)} · vendor ID {p.vendor_plan_id}</p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <button type="button" onClick={() => togglePlan(p)} className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${p.is_active ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-navy-200 bg-white text-navy-500'}`}>{p.is_active ? 'Active' : 'Off'}</button>
                  <button type="button" aria-label="Delete plan" onClick={() => deletePlan(p)} className="rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-red-600"><Trash2 size={13} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className={box}>
        <p className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-navy-500"><Settings2 size={13} /> Vendor setup</p>
        <p className="mb-3 text-[11px] leading-relaxed text-navy-500">
          Where your cable and electricity vendor’s endpoints go (from their API documentation). The vendor’s key is saved in the “API keys” box below.
          Placeholders like {'{iuc}'} and {'{meter}'} are filled in automatically.
        </p>
        <textarea
          className={`${input} min-h-[260px] resize-y font-mono text-[11px] leading-relaxed`}
          spellCheck={false}
          placeholder="Tap “Start from template” and fill in the vendor’s details"
          value={cfg ?? ''}
          onChange={(e) => setCfg(e.target.value)}
        />
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={() => { if (!cfg || window.confirm('Replace what is in the box with the empty template?')) setCfg(JSON.stringify(RIDAMSUB_TEMPLATE, null, 2)) }} className="rounded-lg border border-navy-200 bg-white px-3 py-2 text-xs font-semibold text-navy-900">Start from template</button>
          <button type="button" onClick={saveCfg} disabled={busy === 'cfg' || !cfg} className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border-0 bg-navy-900 py-2 text-xs font-semibold text-white disabled:opacity-50">{busy === 'cfg' ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />} Save vendor setup</button>
        </div>
      </div>
    </div>
  )
}

export default BillsPanel
