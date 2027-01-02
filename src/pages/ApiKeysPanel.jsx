import { useState, useEffect } from 'react'
import { KeyRound, Save, Eye, EyeOff, CheckCircle2, TriangleAlert, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { supabase } from '../services/supabase'

const SIF_API = 'https://jsbeuqdwmokmcxywdjzn.supabase.co/functions/v1/sif-api'

// Keys go to the server function only. The browser never receives a saved key, just its last 4 characters.
const callAdmin = async (action, data) => {
  const { data: { session } } = await supabase.auth.getSession()
  const res = await fetch(SIF_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
    body: JSON.stringify({ action, data }),
  })
  return res.json()
}

const GROUPS = [
  { title: 'SMEPlug', names: ['SME_SECRET_KEY', 'SME_WEBHOOK_SECRET'] },
  { title: 'Cable TV & Electricity vendor', names: ['BILLS_API_KEY'] },
  { title: 'PaymentPoint (virtual accounts)', names: ['PP_SECRET_KEY', 'PP_API_KEY', 'PP_BUSINESS_ID'] },
  { title: 'Aspfiy (Paga accounts)', names: ['ASPFIY_SECRET_KEY', 'ASPFIY_WEBHOOK_URL'] },
]

const sourceBadge = {
  saved: { text: 'Saved here', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', Icon: CheckCircle2 },
  server: { text: 'Using server setting', cls: 'bg-navy-50 text-navy-700 ring-navy-600/20', Icon: KeyRound },
  none: { text: 'Not set', cls: 'bg-red-50 text-red-700 ring-red-600/20', Icon: TriangleAlert },
}

const KeyRow = ({ k, onSaved }) => {
  const [value, setValue] = useState('')
  const [show, setShow] = useState(false)
  const [saving, setSaving] = useState(false)
  const b = sourceBadge[k.source]
  const Icon = b.Icon

  const save = async () => {
    if (!value.trim()) return
    setSaving(true)
    const res = await callAdmin('admin_save_secret', { name: k.name, value }).catch(() => null)
    setSaving(false)
    if (!res?.ok) { toast.error(res?.msg || 'Could not save the key'); return }
    setValue('')
    setShow(false)
    toast.success(`${k.label} updated`)
    onSaved()
  }

  return (
    <div className="border-t border-navy-100 py-3 first:border-t-0 first:pt-0">
      <div className="mb-1.5 flex items-start justify-between gap-2">
        <div>
          <p className="text-[13px] font-semibold text-navy-900">{k.label}</p>
          <p className="text-[11px] text-navy-500">{k.help}</p>
        </div>
        <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${b.cls}`}>
          <Icon size={11} /> {b.text}
        </span>
      </div>
      {k.hint && (
        <p className="mb-1.5 text-[11px] text-navy-500">
          Current: <span className="font-mono">{k.hint}</span>
          {k.updated_at && ` · changed ${new Date(k.updated_at).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}`}
        </p>
      )}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            type={show ? 'text' : 'password'}
            autoComplete="off"
            spellCheck={false}
            placeholder={k.source === 'none' ? 'Paste the key' : 'Paste the new key'}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="w-full rounded-xl border border-navy-200 bg-white py-2.5 pl-3 pr-10 font-mono text-xs text-navy-900 outline-none transition placeholder:font-sans placeholder:text-navy-300 focus:border-navy-900 focus:ring-4 focus:ring-navy-900/10"
          />
          <button
            type="button"
            onClick={() => setShow(!show)}
            aria-label={show ? 'Hide key' : 'Show key'}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 border-0 bg-transparent p-1 text-navy-400 hover:text-navy-700"
          >
            {show ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </div>
        <button
          type="button"
          onClick={save}
          disabled={saving || !value.trim()}
          className="flex items-center gap-1.5 rounded-xl border-0 bg-navy-900 px-4 text-xs font-semibold text-white transition hover:bg-navy-800 active:scale-95 disabled:opacity-40"
        >
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Save
        </button>
      </div>
    </div>
  )
}

const ApiKeysPanel = () => {
  const [keys, setKeys] = useState(null)
  const [failed, setFailed] = useState(false)

  const load = async () => {
    const res = await callAdmin('admin_list_secrets').catch(() => null)
    if (res?.keys) { setKeys(res.keys); setFailed(false) } else setFailed(true)
  }
  useEffect(() => { load() }, [])

  return (
    <div className="rounded-2xl border border-navy-100 bg-navy-50/70 p-4">
      <h3 className="mb-1 flex items-center gap-2 text-sm font-bold text-navy-900"><KeyRound size={16} /> API keys</h3>
      <p className="mb-4 text-xs text-navy-500">
        When you rotate a key at the vendor, paste the new one here and tap Save. It works on the next purchase, with no redeploy.
        Saved keys are never shown again, only the last 4 characters.
      </p>

      {failed ? (
        <p className="rounded-xl bg-red-50 px-3 py-2.5 text-xs text-red-700">
          Could not load the keys. Make sure the API keys SQL has been run and the latest sif-api is deployed.
        </p>
      ) : !keys ? (
        <div className="flex items-center gap-2 py-4 text-xs text-navy-500"><Loader2 size={15} className="animate-spin" /> Loading...</div>
      ) : (
        <div className="space-y-4">
          {GROUPS.map((g) => (
            <div key={g.title} className="rounded-xl border border-navy-100 bg-white p-3.5">
              <p className="mb-3 text-xs font-bold uppercase tracking-wide text-navy-500">{g.title}</p>
              {g.names.map((n) => {
                const k = keys.find((x) => x.name === n)
                return k ? <KeyRow key={n} k={k} onSaved={load} /> : null
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default ApiKeysPanel
