import { useState, useEffect } from 'react'
import { Percent, Save, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { callApi } from '../services/api'
import { loadSettings } from '../services/siteSettings'
import { feeConfig, computeFee } from '../services/fundingFees'

const input = 'w-full rounded-xl border border-navy-200 bg-white px-4 py-3 text-sm text-navy-900 outline-none transition placeholder:text-navy-300 focus:border-navy-900 focus:ring-4 focus:ring-navy-900/10'
const label = 'mb-1.5 block text-[13px] font-medium text-navy-600'
const naira = (n) => `₦${Number(n).toLocaleString('en-NG')}`

const TYPES = [
  { id: 'none', text: 'No charge' },
  { id: 'flat', text: 'Flat amount' },
  { id: 'percent', text: 'Percentage' },
]

const Card = ({ title, sub, p, f, setF }) => {
  const c = { type: f[`fee_${p}_type`], value: f[`fee_${p}_value`], min: f[`fee_${p}_min`], max: f[`fee_${p}_max`] }
  const set = (k, v) => setF({ ...f, [`fee_${p}_${k}`]: v })
  const sample = 5000
  const fee = computeFee(sample, c)
  return (
    <div className="rounded-xl border border-navy-100 bg-white p-3.5">
      <p className="text-xs font-bold uppercase tracking-wide text-navy-500">{title}</p>
      <p className="mb-3 text-[11px] text-navy-400">{sub}</p>

      <div className="mb-3 grid grid-cols-3 gap-1 rounded-xl bg-navy-50 p-1">
        {TYPES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => set('type', t.id)}
            className={`rounded-lg border-0 py-2 text-xs font-semibold transition ${c.type === t.id ? 'bg-navy-900 text-white shadow' : 'bg-transparent text-navy-600'}`}
          >
            {t.text}
          </button>
        ))}
      </div>

      {c.type !== 'none' && (
        <div className="space-y-3">
          <div>
            <label className={label}>{c.type === 'flat' ? 'Charge per deposit (₦)' : 'Percentage (%)'}</label>
            <input className={input} type="number" inputMode="decimal" min="0" step="any" value={c.value} onChange={(e) => set('value', e.target.value)} />
          </div>
          {c.type === 'percent' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={label}>Minimum (₦)</label>
                <input className={input} type="number" inputMode="decimal" min="0" step="any" value={c.min} onChange={(e) => set('min', e.target.value)} />
              </div>
              <div>
                <label className={label}>Maximum (₦)</label>
                <input className={input} type="number" inputMode="decimal" min="0" step="any" placeholder="0 = none" value={c.max} onChange={(e) => set('max', e.target.value)} />
              </div>
            </div>
          )}
        </div>
      )}

      <p className="mt-3 rounded-lg bg-navy-50 px-3 py-2 text-[11px] text-navy-600">
        Example: customer sends {naira(sample)} → charge {naira(fee)} → wallet receives <strong>{naira(Math.max(sample - fee, 0))}</strong>
      </p>
    </div>
  )
}

const FundingFeesPanel = () => {
  const [f, setF] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadSettings(true).then((s) => {
      const out = {}
      ;['pp', 'asp'].forEach((p) => {
        const c = feeConfig(s, p)
        out[`fee_${p}_type`] = c.type
        out[`fee_${p}_value`] = String(c.value)
        out[`fee_${p}_min`] = String(c.min)
        out[`fee_${p}_max`] = String(c.max)
      })
      setF(out)
    })
  }, [])

  const save = async () => {
    setSaving(true)
    const res = await callApi('admin_save_settings', { settings: f }).catch(() => null)
    setSaving(false)
    if (!res?.ok) { toast.error(res?.msg || 'Could not save. Make sure the latest sif-api is deployed.'); return }
    await loadSettings(true)
    toast.success('Funding charges saved')
  }

  return (
    <div className="rounded-2xl border border-navy-100 bg-navy-50/70 p-4">
      <h3 className="mb-1 flex items-center gap-2 text-sm font-bold text-navy-900"><Percent size={16} /> Funding charges</h3>
      <p className="mb-4 text-xs text-navy-500">What you keep from each deposit when a customer funds their wallet by bank transfer. It is taken off automatically, and customers see the charge on the Fund wallet page. It applies to new deposits from the moment you save.</p>

      {!f ? (
        <div className="flex items-center gap-2 py-4 text-xs text-navy-500"><Loader2 size={15} className="animate-spin" /> Loading...</div>
      ) : (
        <div className="space-y-4">
          <Card title="PaymentPoint" sub="Customers paying into their PalmPay account" p="pp" f={f} setF={setF} />
          <Card title="Aspfiy" sub="Customers paying into their Paga account" p="asp" f={f} setF={setF} />
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-xl border-0 bg-navy-900 py-3 text-sm font-semibold text-white transition active:scale-[0.98] disabled:opacity-60"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Save funding charges
          </button>
        </div>
      )}
    </div>
  )
}

export default FundingFeesPanel