import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CheckCircle2, Clock, XCircle, Copy, LifeBuoy } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../services/supabase'
import toast from 'react-hot-toast'
import { PageHeader, Skeleton, money } from '../components/ui'

const statusStyles = {
  success: { ring: 'bg-emerald-50 text-emerald-600', pill: 'bg-emerald-50 text-emerald-700', label: 'Successful', Icon: CheckCircle2 },
  pending: { ring: 'bg-amber-50 text-amber-600', pill: 'bg-amber-50 text-amber-700', label: 'Pending', Icon: Clock },
  failed: { ring: 'bg-red-50 text-red-600', pill: 'bg-red-50 text-red-700', label: 'Failed', Icon: XCircle },
}

const typeLabels = { airtime: 'Airtime', data: 'Data', cable: 'Cable TV', electricity: 'Electricity', wallet_funding: 'Wallet Funding', adjustment: 'Wallet adjustment' }

const TransactionDetails = () => {
  const navigate = useNavigate()
  const { id } = useParams()
  const { user } = useAuth()
  const [txn, setTxn] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchTxn = async () => {
      const { data } = await supabase
        .from('transactions')
        .select('*')
        .eq('id', id)
        .eq('user_id', user.id) // users can only open their own transactions
        .maybeSingle()
      setTxn(data)
      setLoading(false)
    }
    fetchTxn()
  }, [id])

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success('Copied!')
    } catch {
      toast.error('Could not copy')
    }
  }

  const st = statusStyles[txn?.status] || statusStyles.pending
  const isFunding = txn?.type === 'wallet_funding' || (txn?.type === 'adjustment' && txn?.meta?.direction === 'credit')
  const Icon = st.Icon

  const rows = txn ? [
    { label: 'Type', value: typeLabels[txn.type] || txn.type },
    txn.network && { label: 'Network', value: txn.network },
    txn.phone_number && { label: 'Phone number', value: txn.phone_number },
    txn.meta?.customer_name && { label: 'Account name', value: txn.meta.customer_name },
    txn.meta?.number && { label: txn.type === 'electricity' ? 'Meter number' : 'Decoder number', value: txn.meta.number },
    { label: 'Description', value: txn.description },
    {
      label: 'Date & time',
      value: new Date(txn.created_at).toLocaleString('en-NG', {
        day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
      }),
    },
    { label: 'Reference', value: txn.reference, copyable: true },
  ].filter(Boolean) : []

  return (
    <div className="mx-auto min-h-screen w-full max-w-[420px] bg-white pb-8">
      <PageHeader title="Transaction details" onBack={() => navigate(-1)} />

      <div className="px-4 pt-6">
        {loading ? (
          <div className="space-y-4">
            <Skeleton className="mx-auto h-20 w-20 rounded-full" />
            <Skeleton className="mx-auto h-8 w-40" />
            <Skeleton className="h-56 w-full" />
          </div>
        ) : !txn ? (
          <div className="py-12 text-center">
            <p className="mb-4 text-sm text-navy-500">Transaction not found</p>
            <button
              onClick={() => navigate('/transactions')}
              className="rounded-xl border-0 bg-navy-900 px-6 py-3 text-sm font-semibold text-white"
            >
              Back to history
            </button>
          </div>
        ) : (
          <>
            <div className="mb-6 flex flex-col items-center text-center">
              <div className={`mb-3 grid h-20 w-20 place-items-center rounded-full ${st.ring}`}>
                <Icon size={40} strokeWidth={1.75} />
              </div>
              <p className="text-3xl font-extrabold text-navy-900">{isFunding ? '+' : '-'}{money(txn.amount)}</p>
              <span className={`mt-2 inline-block rounded-full px-3.5 py-1 text-xs font-semibold ${st.pill}`}>{st.label}</span>
              {txn.status === 'pending' && (
                <p className="mt-3 text-xs text-navy-500">
                  This order is still being processed. If it takes more than 10 minutes, contact support.
                </p>
              )}
              {txn.status === 'failed' && (
                <p className="mt-3 text-xs text-navy-500">This transaction did not go through.</p>
              )}
            </div>

            {txn.meta?.token && (
              <div className="mb-5 rounded-2xl border-2 border-dashed border-navy-200 bg-navy-50 px-4 py-4 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-navy-500">Electricity token</p>
                <p className="mt-1 break-all font-mono text-xl font-extrabold tracking-wider text-navy-900">{txn.meta.token}</p>
                <button
                  type="button"
                  onClick={() => copy(txn.meta.token)}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-navy-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900"
                >
                  <Copy size={13} /> Copy token
                </button>
              </div>
            )}

            <div className="mb-5 rounded-2xl border border-navy-100 bg-navy-50 px-4">
              {rows.map((row, i) => (
                <div
                  key={row.label}
                  className={`flex items-start justify-between gap-4 py-3 ${i < rows.length - 1 ? 'border-b border-navy-100' : ''}`}
                >
                  <span className="shrink-0 text-xs text-navy-500">{row.label}</span>
                  <span className="flex items-start gap-2 break-all text-right text-xs font-semibold text-navy-900">
                    {row.value}
                    {row.copyable && row.value && (
                      <button
                        type="button"
                        onClick={() => copy(row.value)}
                        aria-label="Copy reference"
                        className="shrink-0 border-0 bg-transparent p-0.5 text-navy-400 hover:text-navy-800"
                      >
                        <Copy size={14} />
                      </button>
                    )}
                  </span>
                </div>
              ))}
            </div>

            <button
              onClick={() => navigate('/support')}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-navy-200 bg-white py-3.5 text-sm font-semibold text-navy-900 transition hover:bg-navy-50"
            >
              <LifeBuoy size={17} /> Report a problem with this transaction
            </button>
          </>
        )}
      </div>
    </div>
  )
}

export default TransactionDetails
