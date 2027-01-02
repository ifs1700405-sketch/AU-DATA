import { useState } from 'react'
import toast from 'react-hot-toast'
import { ChevronDown, ChevronUp, Plus, Minus, Ban, CheckCircle2 } from 'lucide-react'
import { callApi } from '../services/api'
import { money } from '../components/ui'

const softBtn = 'rounded-lg border border-navy-200 bg-white px-3 py-2 text-xs font-semibold text-navy-900 transition hover:bg-navy-50 active:scale-95 disabled:opacity-50'

// One customer in Admin → Users: balance, credit/debit, and switch the account on or off
const UserRow = ({ u, onChanged }) => {
  const [open, setOpen] = useState(false)
  const [direction, setDirection] = useState('credit')
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const active = u.is_active !== false

  const apply = async () => {
    const n = parseFloat(amount)
    if (!n || n <= 0) { toast.error('Enter an amount'); return }
    if (reason.trim().length < 3) { toast.error('Write a short reason'); return }
    const word = direction === 'credit' ? 'Credit' : 'Debit'
    if (!window.confirm(`${word} ${money(n)} ${direction === 'credit' ? 'to' : 'from'} ${u.full_name}?`)) return
    setBusy(true)
    try {
      const res = await callApi('admin_adjust_wallet', {
        user_id: u.id, direction, amount: n, reason: reason.trim(), request_id: crypto.randomUUID(),
      })
      if (res?.ok) {
        toast.success(`${word}ed ${money(n)}. New balance ${money(res.balance)}`)
        setAmount(''); setReason('')
        onChanged()
      } else {
        toast.error(res?.msg || res?.error || 'Could not complete that')
      }
    } catch { toast.error('Network problem. Check the balance before trying again') }
    setBusy(false)
  }

  const toggleActive = async () => {
    const next = !active
    const msg = next
      ? `Activate ${u.full_name}? They will be able to use the app again.`
      : `Deactivate ${u.full_name}? They will not be able to buy anything until you activate them again.`
    if (!window.confirm(msg)) return
    setBusy(true)
    try {
      const res = await callApi('admin_set_user_active', { user_id: u.id, active: next })
      if (res?.ok) { toast.success(next ? 'Account activated' : 'Account deactivated'); onChanged() }
      else toast.error(res?.msg || res?.error || 'Could not change the account')
    } catch { toast.error('Network problem. Try again') }
    setBusy(false)
  }

  return (
    <div className="rounded-2xl border border-navy-100 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold text-white ${active ? 'bg-navy-900' : 'bg-navy-300'}`}>
            {u.full_name?.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-navy-900">
              {u.full_name}
              {!active && <span className="ml-1.5 rounded-md bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-red-600">Deactivated</span>}
            </p>
            <p className="text-xs text-navy-500">{u.phone}</p>
            <p className="truncate text-[11px] text-navy-400">{u.email}</p>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-sm font-bold text-navy-900">{money(u.wallet_balance)}</p>
          <p className="text-[11px] text-navy-400">Balance</p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="mt-3 flex w-full items-center justify-center gap-1 rounded-lg bg-navy-50 py-1.5 text-xs font-semibold text-navy-700 transition hover:bg-navy-100"
      >
        Manage {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>

      {open && (
        <div className="mt-3 space-y-3">
          <div className="rounded-xl border border-navy-100 bg-navy-50/70 p-3">
            <p className="mb-2 text-[12px] font-semibold text-navy-700">Adjust wallet</p>
            <div className="mb-2 grid grid-cols-2 gap-2">
              {[['credit', 'Credit', Plus], ['debit', 'Debit', Minus]].map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDirection(id)}
                  className={`flex items-center justify-center gap-1 rounded-lg border py-2 text-xs font-semibold transition active:scale-95 ${
                    direction === id ? 'border-navy-900 bg-navy-900 text-white' : 'border-navy-200 bg-white text-navy-700'
                  }`}
                >
                  <Icon size={13} /> {label}
                </button>
              ))}
            </div>
            <input
              type="number" inputMode="decimal" placeholder="Amount (₦)" value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="mb-2 w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-sm text-navy-900 outline-none focus:border-navy-900"
            />
            <input
              type="text" maxLength={200} placeholder="Reason (the customer will see it)" value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="mb-2 w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-sm text-navy-900 outline-none focus:border-navy-900"
            />
            <button type="button" className="btn-primary w-full" disabled={busy} onClick={apply}>
              {direction === 'credit' ? 'Credit wallet' : 'Debit wallet'}
            </button>
          </div>

          {u.is_admin ? (
            <p className="text-center text-[11px] text-navy-400">Admin accounts cannot be deactivated</p>
          ) : (
            <button type="button" disabled={busy} onClick={toggleActive} className={`${softBtn} flex w-full items-center justify-center gap-1.5 ${active ? 'text-red-600' : 'text-emerald-700'}`}>
              {active ? <><Ban size={14} /> Deactivate account</> : <><CheckCircle2 size={14} /> Activate account</>}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default UserRow