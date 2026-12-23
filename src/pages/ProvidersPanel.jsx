import { useState, useEffect } from 'react'
import { supabase } from '../services/supabase'
import toast from 'react-hot-toast'

const SIF_API = 'https://yxevjqjbiyrvteimrbrz.supabase.co/functions/v1/sif-api'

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

const card = { background: '#ffffff', border: '1px solid #e8f0f8', borderRadius: '10px', padding: '12px', marginBottom: '8px' }
const panel = { background: '#f0f5fb', borderRadius: '12px', padding: '16px', marginBottom: '20px', border: '1px solid #c5d5e8' }
const h3 = { fontSize: '14px', fontWeight: '600', color: '#0d2246', marginBottom: '12px' }
const small = { fontSize: '11px', color: '#5a7fa8' }
const chip = (on) => ({
  fontSize: '10px', padding: '3px 9px', borderRadius: '20px', fontWeight: '600',
  background: on ? '#e6f5ee' : '#fdecea', color: on ? '#1a7f4b' : '#c0392b',
})
const ghostBtn = { background: '#f0f5fb', color: '#0d2246', border: '1px solid #c5d5e8', borderRadius: '8px', padding: '6px 12px', fontSize: '11px', fontWeight: '600', cursor: 'pointer' }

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
        <div style={panel}>
          <h3 style={h3}>{form.id ? `✏️ Edit ${form.name}` : '➕ Add New Provider'}</h3>

          {input('Provider Name', 'name', 'e.g. Ridamsub')}
          {input('API URL (the "buy data" address)', 'api_url', 'https://vendor.com/api/data/')}
          <div className="input-group">
            <label>API Key {form.has_key && <span style={small}>(saved — leave blank to keep it)</span>}</label>
            <input type="password" autoComplete="off" placeholder={form.has_key ? '••••••••' : "Vendor's API key / token"} value={form.api_key} onChange={(e) => setF({ api_key: e.target.value })} />
          </div>

          <p style={{ ...small, marginBottom: '8px', fontWeight: '600' }}>Network IDs at this vendor (leave blank for networks they don't sell)</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            {NETWORKS.map((n) => (
              <div className="input-group" key={n}>
                <label>{n}</label>
                <input type="text" value={form.net[n]} onChange={(e) => setF({ net: { ...form.net, [n]: e.target.value } })} />
              </div>
            ))}
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#0d2246', margin: '4px 0 8px' }}>
            <input type="checkbox" checked={form.is_backup} onChange={(e) => setF({ is_backup: e.target.checked })} />
            Use as backup — try this vendor if another one clearly fails
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#0d2246', marginBottom: '8px' }}>
            <input type="checkbox" checked={form.is_active} onChange={(e) => setF({ is_active: e.target.checked })} />
            Active
          </label>

          <button type="button" onClick={() => setF({ advanced: !form.advanced })} style={{ ...ghostBtn, marginBottom: '10px' }}>
            {form.advanced ? '▲ Hide' : '▼ Show'} advanced (only if this vendor is different)
          </button>

          {form.advanced && (
            <>
              {input('Key header name', 'auth_header', 'Authorization')}
              {input('Key prefix (e.g. "Token " or "Bearer ", blank for none)', 'auth_prefix', 'Token ')}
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
                  style={{ width: '100%', fontFamily: 'monospace', fontSize: '12px', border: '1px solid #c5d5e8', borderRadius: '8px', padding: '10px' }}
                />
                <p style={small}>Placeholders: {'{network_id}'} {'{plan_id}'} {'{phone}'} {'{reference}'} {'{network}'}</p>
              </div>
              {input('Where is the status in the reply?', 'status_path', 'Status  (or data.status)')}
              {input('Words that mean SUCCESS', 'success_values', 'successful,success')}
              {input('Words that mean PENDING', 'pending_values', 'pending,processing')}
              {input('Words that mean FAILED', 'failed_values', 'failed,error')}
              {input('Backup order (lower tries first)', 'priority', '100', 'number')}
            </>
          )}

          <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
            <button className="btn-primary" disabled={saving} onClick={() => saveProvider(form)} style={{ flex: 1 }}>
              {saving ? 'Saving...' : '💾 Save Provider'}
            </button>
            <button onClick={() => setForm(null)} style={{ flex: 1, background: '#f0f5fb', color: '#0d2246', border: '1px solid #c5d5e8', borderRadius: '10px', padding: '14px', fontSize: '14px', cursor: 'pointer' }}>Cancel</button>
          </div>
        </div>
      ) : (
        <button className="btn-primary" onClick={() => setForm(emptyForm())} style={{ marginBottom: '20px' }}>➕ Add New Provider</button>
      )}

      {/* ── Provider list ── */}
      <h3 style={h3}>📋 All Providers</h3>
      <div style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <p style={{ fontSize: '13px', fontWeight: '600', color: '#0d2246' }}>SMEPlug</p>
            <p style={small}>Built in — key is saved as a server secret</p>
          </div>
          <span style={chip(true)}>Built-in</span>
        </div>
      </div>
      {list.map((p) => (
        <div key={p.id} style={card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
            <div style={{ minWidth: 0 }}>
              <p style={{ fontSize: '13px', fontWeight: '600', color: '#0d2246' }}>{p.name}</p>
              <p style={{ ...small, wordBreak: 'break-all' }}>{p.api_url}</p>
              <p style={small}>{p.has_key ? '🔑 Key saved' : '⚠️ No key saved'}</p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-end' }}>
              <span style={chip(p.is_active)}>{p.is_active ? 'Active' : 'Inactive'}</span>
              {p.is_backup && <span style={{ ...chip(true), background: '#fff5e0', color: '#b07c00' }}>Backup</span>}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '6px', marginTop: '10px', flexWrap: 'wrap' }}>
            <button style={ghostBtn} onClick={() => setForm(formFromProvider(p))}>Edit</button>
            <button style={ghostBtn} onClick={() => quickToggle(p, 'is_active')}>{p.is_active ? 'Switch off' : 'Switch on'}</button>
            <button style={ghostBtn} onClick={() => quickToggle(p, 'is_backup')}>{p.is_backup ? 'Not a backup' : 'Make backup'}</button>
          </div>
        </div>
      ))}

      {/* ── Plan IDs per provider ── */}
      <div style={{ ...panel, marginTop: '20px' }}>
        <h3 style={h3}>🔢 Plan IDs</h3>
        <p style={{ ...small, marginBottom: '12px' }}>
          Each vendor has its own ID for the same plan. Pick a vendor and enter the ID for every plan you want it to be able to deliver
          (as the main provider or as a backup). SMEPlug IDs are still set on the plan itself.
        </p>
        <div className="input-group">
          <label>Provider</label>
          <select value={mapProviderId} onChange={(e) => loadMapping(e.target.value)}>
            <option value="">Select a provider…</option>
            {list.map((p) => (<option key={p.id} value={p.id}>{p.name}</option>))}
          </select>
        </div>

        {mapProvider && (
          <>
            {plans.map((pl) => (
              <div key={pl.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', padding: '8px 0', borderBottom: '1px solid #dfe9f5' }}>
                <div style={{ minWidth: 0 }}>
                  <p style={{ fontSize: '12px', fontWeight: '600', color: '#0d2246' }}>{pl.plan_name}</p>
                  <p style={small}>{pl.network} · ₦{parseFloat(pl.selling_price || 0).toLocaleString()}</p>
                </div>
                <input
                  type="text"
                  placeholder="Plan ID"
                  value={mapValues[pl.id] ?? ''}
                  onChange={(e) => setMapValues({ ...mapValues, [pl.id]: e.target.value })}
                  style={{ width: '90px', border: '1px solid #c5d5e8', borderRadius: '6px', padding: '8px', fontSize: '12px' }}
                />
              </div>
            ))}
            <button className="btn-primary" disabled={mapSaving || !dirty} onClick={saveMapping} style={{ marginTop: '12px' }}>
              {mapSaving ? 'Saving...' : dirty ? '💾 Save Plan IDs' : 'No changes'}
            </button>
          </>
        )}
      </div>
    </>
  )
}

export default ProvidersPanel