import { useLocation, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { CheckCircle2, XCircle, Clock, Info, Copy, Check } from 'lucide-react'
import { money } from '../components/ui'

const TransactionResult = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { success, message, amount, description, type, token } = location.state || {}

  const waiting = success && /processed|processing|received|shortly/i.test(message || '')
  const tone = !success
    ? { ring: 'bg-red-50 text-red-600', amount: 'text-red-600', box: 'bg-red-50 text-red-700', Icon: XCircle, title: 'Transaction failed' }
    : waiting
      ? { ring: 'bg-amber-50 text-amber-600', amount: 'text-navy-900', box: 'bg-amber-50 text-amber-800', Icon: Clock, title: 'Order received' }
      : { ring: 'bg-emerald-50 text-emerald-600', amount: 'text-navy-900', box: 'bg-emerald-50 text-emerald-800', Icon: CheckCircle2, title: 'Transaction successful' }
  const Icon = tone.Icon
  const [copied, setCopied] = useState(false)
  const copyToken = async () => {
    try { await navigator.clipboard.writeText(token); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { /* ignore */ }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[420px] flex-col items-center justify-center bg-white px-6 py-10">
      <div className={`mb-5 grid h-24 w-24 place-items-center rounded-full ${tone.ring}`}>
        <Icon size={48} strokeWidth={1.75} />
      </div>

      <h1 className="mb-2 text-center text-2xl font-extrabold tracking-tight text-navy-900">{tone.title}</h1>

      {amount && <p className={`mb-2 text-4xl font-extrabold ${tone.amount}`}>{money(amount)}</p>}

      {description && <p className="mb-5 text-center text-sm text-navy-500">{description}</p>}

      {message && (
        <div className={`mb-4 w-full rounded-2xl px-5 py-3.5 text-center text-[13px] font-medium ${tone.box}`}>
          {message}
        </div>
      )}

      {success && token && (
        <div className="mb-4 w-full rounded-2xl border-2 border-dashed border-navy-200 bg-navy-50 px-4 py-4 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-navy-500">Your electricity token</p>
          <p className="mt-1 break-all font-mono text-xl font-extrabold tracking-wider text-navy-900">{token}</p>
          <button
            type="button"
            onClick={copyToken}
            className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-navy-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900"
          >
            {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? 'Copied' : 'Copy token'}
          </button>
          <p className="mt-2 text-[11px] text-navy-500">Also saved in this transaction under History.</p>
        </div>
      )}

      {!success && (
        <div className="mb-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-[12px] text-amber-800">
          <Info size={15} className="shrink-0" />
          Your wallet was not debited. Please try again.
        </div>
      )}

      <div className="mt-2 w-full space-y-2.5">
        <button
          onClick={() => navigate('/dashboard')}
          className="w-full rounded-xl border-0 bg-navy-900 py-3.5 text-[15px] font-semibold text-white shadow-lg shadow-navy-900/20 transition hover:bg-navy-800 active:scale-[0.99]"
        >
          Back to dashboard
        </button>

        {success && (
          <button
            onClick={() => navigate(type === 'airtime' ? '/buy-airtime' : type === 'cable' ? '/cable-tv' : type === 'electricity' ? '/electricity' : '/buy-data')}
            className="w-full rounded-xl border border-navy-200 bg-white py-3.5 text-[15px] font-semibold text-navy-900 transition hover:bg-navy-50 active:scale-[0.99]"
          >
            Buy again
          </button>
        )}
      </div>
    </div>
  )
}

export default TransactionResult
