import { Inbox, ArrowLeft } from 'lucide-react'

export const money = (n) =>
  `₦${parseFloat(n || 0).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`

const statusStyles = {
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  pending: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  failed: 'bg-red-50 text-red-700 ring-red-600/20',
}

export const StatusBadge = ({ status }) => (
  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ring-1 ring-inset ${statusStyles[status] || statusStyles.pending}`}>
    {status}
  </span>
)

export const Card = ({ className = '', children, ...rest }) => (
  <div className={`rounded-2xl border border-navy-100 bg-white p-4 shadow-sm ${className}`} {...rest}>
    {children}
  </div>
)

export const Skeleton = ({ className = '' }) => (
  <div className={`animate-pulse rounded-lg bg-navy-100 ${className}`} />
)

export const Empty = ({ icon: Icon = Inbox, title, text }) => (
  <div className="flex flex-col items-center rounded-2xl bg-navy-50 px-6 py-10 text-center">
    <div className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-white text-navy-400 shadow-sm">
      <Icon size={22} />
    </div>
    <p className="text-sm font-semibold text-navy-900">{title}</p>
    {text && <p className="mt-1 text-xs text-navy-500">{text}</p>}
  </div>
)

// ---- Shared pieces for the buy / PIN / result screens ----

export const PageHeader = ({ title, onBack }) => (
  <div className="flex items-center gap-3 bg-navy-900 px-4 py-4 text-white">
    <button
      type="button"
      onClick={onBack}
      aria-label="Go back"
      className="grid h-9 w-9 place-items-center rounded-full border-0 bg-white/10 text-white transition hover:bg-white/20"
    >
      <ArrowLeft size={18} />
    </button>
    <h1 className="text-base font-semibold">{title}</h1>
  </div>
)

export const SectionLabel = ({ children }) => (
  <p className="mb-2.5 text-[13px] font-semibold text-navy-600">{children}</p>
)

export const networkStyles = {
  MTN: { dot: 'bg-yellow-400', on: 'border-yellow-400 bg-yellow-50 text-yellow-900' },
  Airtel: { dot: 'bg-red-500', on: 'border-red-500 bg-red-50 text-red-800' },
  Glo: { dot: 'bg-green-600', on: 'border-green-600 bg-green-50 text-green-800' },
  '9mobile': { dot: 'bg-emerald-800', on: 'border-emerald-800 bg-emerald-50 text-emerald-900' },
}

export const NetworkPicker = ({ value, onChange }) => (
  <div className="grid grid-cols-4 gap-2">
    {Object.keys(networkStyles).map((id) => {
      const s = networkStyles[id]
      const active = value === id
      return (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 px-1 py-3 text-[12px] font-bold transition active:scale-95 ${
            active ? s.on : 'border-navy-100 bg-white text-navy-600 hover:border-navy-200'
          }`}
        >
          <span className={`h-3 w-3 rounded-full ${s.dot}`} />
          {id}
        </button>
      )
    })}
  </div>
)

export const SummaryRow = ({ label, value }) => (
  <div className="flex justify-between py-1.5 text-[13px]">
    <span className="text-navy-500">{label}</span>
    <span className="font-semibold text-navy-900">{value}</span>
  </div>
)

export const PrimaryButton = ({ children, loading, loadingText = 'Processing...', ...props }) => (
  <button
    {...props}
    disabled={props.disabled || loading}
    className="flex w-full items-center justify-center gap-2 rounded-xl border-0 bg-navy-900 py-3.5 text-[15px] font-semibold text-white shadow-lg shadow-navy-900/20 transition hover:bg-navy-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
  >
    {loading ? loadingText : children}
  </button>
)

export const WalletStrip = ({ balance }) => (
  <div className="mb-5 flex items-center justify-between rounded-2xl bg-navy-50 px-4 py-3">
    <span className="text-[13px] text-navy-500">Wallet balance</span>
    <span className="text-[15px] font-bold text-navy-900">₦{parseFloat(balance || 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}</span>
  </div>
)

export const PageLoader = ({ text = 'Loading...' }) => (
  <div className="grid min-h-screen place-items-center bg-white">
    <div className="flex flex-col items-center">
      <div className="relative mb-5">
        <span className="absolute inset-0 animate-ping rounded-3xl bg-navy-900/10" />
        <div className="relative grid h-16 w-16 place-items-center rounded-2xl bg-navy-900 text-lg font-extrabold tracking-widest text-white shadow-lg shadow-navy-900/20">
          A.U.
        </div>
      </div>
      <p className="text-xs font-medium text-navy-500">{text}</p>
    </div>
  </div>
)
