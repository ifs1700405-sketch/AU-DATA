import { useState, useEffect } from 'react'
import { Phone, Users, Mail, Banknote, Landmark, Save, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { callApi } from '../services/api'
import { loadSettings } from '../services/siteSettings'

const input = 'w-full rounded-xl border border-navy-200 bg-white px-4 py-3 text-sm text-navy-900 outline-none transition placeholder:text-navy-300 focus:border-navy-900 focus:ring-4 focus:ring-navy-900/10'
const label = 'mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-navy-600'

// Shows 2348012345678 as 08012345678 for easier reading
const toLocal = (n) => (String(n || '').startsWith('234') ? '0' + String(n).slice(3) : String(n || ''))

const ContactSettingsPanel = () => {
  const [f, setF] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadSettings(true).then((s) => setF({
      support_whatsapp: toLocal(s.support_whatsapp),
      community_link: s.community_link || '',
      support_email: s.support_email || '',
      a2c_rate_note: s.a2c_rate_note || '',
      manual_bank_name: s.manual_bank_name || '',
      manual_account_name: s.manual_account_name || '',
      manual_account_number: s.manual_account_number || '',
    }))
  }, [])

  const save = async () => {
    setSaving(true)
    const res = await callApi('admin_save_settings', { settings: f }).catch(() => null)
    setSaving(false)
    if (!res?.ok) { toast.error(res?.msg || 'Could not save. Make sure the services SQL has been run.'); return }
    await loadSettings(true)
    toast.success('Contact settings saved')
  }

  return (
    <div className="rounded-2xl border border-navy-100 bg-navy-50/70 p-4">
      <h3 className="mb-1 flex items-center gap-2 text-sm font-bold text-navy-900"><Phone size={16} /> Contact &amp; support</h3>
      <p className="mb-4 text-xs text-navy-500">These show on the Support page and on Airtime to Cash. Change them here at any time, with no update needed.</p>

      {!f ? (
        <div className="flex items-center gap-2 py-4 text-xs text-navy-500"><Loader2 size={15} className="animate-spin" /> Loading...</div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-navy-100 bg-white p-3.5">
            <p className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-navy-500"><Landmark size={13} /> Manual funding account</p>
            <div className="space-y-3">
              <div>
                <label className={label}>Bank name</label>
                <input className={input} placeholder="e.g. PALMPAY" value={f.manual_bank_name} onChange={(e) => setF({ ...f, manual_bank_name: e.target.value })} />
              </div>
              <div>
                <label className={label}>Account name</label>
                <input className={input} value={f.manual_account_name} onChange={(e) => setF({ ...f, manual_account_name: e.target.value })} />
              </div>
              <div>
                <label className={label}>Account number</label>
                <input className={input} type="tel" inputMode="numeric" value={f.manual_account_number} onChange={(e) => setF({ ...f, manual_account_number: e.target.value })} />
              </div>
            </div>
            <p className="mt-2 text-[11px] text-navy-400">Customers see this on Fund wallet → Manual transfer.</p>
          </div>
          <div>
            <label className={label}><Phone size={13} /> Support WhatsApp number</label>
            <input className={input} type="tel" inputMode="tel" placeholder="08012345678" value={f.support_whatsapp} onChange={(e) => setF({ ...f, support_whatsapp: e.target.value })} />
          </div>
          <div>
            <label className={label}><Users size={13} /> Community group link</label>
            <input className={input} type="url" placeholder="https://chat.whatsapp.com/..." value={f.community_link} onChange={(e) => setF({ ...f, community_link: e.target.value })} />
            <p className="mt-1 text-[11px] text-navy-400">Leave empty to hide the community option.</p>
          </div>
          <div>
            <label className={label}><Mail size={13} /> Support email</label>
            <input className={input} type="email" placeholder="support@yourdomain.com" value={f.support_email} onChange={(e) => setF({ ...f, support_email: e.target.value })} />
            <p className="mt-1 text-[11px] text-navy-400">Leave empty to hide the email option.</p>
          </div>
          <div>
            <label className={label}><Banknote size={13} /> Airtime to Cash note (optional)</label>
            <textarea
              className={`${input} min-h-[84px] resize-y`}
              maxLength={300}
              placeholder="e.g. We pay 75% of your airtime value. MTN and Airtel only."
              value={f.a2c_rate_note}
              onChange={(e) => setF({ ...f, a2c_rate_note: e.target.value })}
            />
            <p className="mt-1 text-[11px] text-navy-400">Shown at the top of the Airtime to Cash page.</p>
          </div>
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-xl border-0 bg-navy-900 py-3 text-sm font-semibold text-white transition hover:bg-navy-800 active:scale-[0.99] disabled:opacity-50"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Save contact settings
          </button>
        </div>
      )}
    </div>
  )
}

export default ContactSettingsPanel
