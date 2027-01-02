import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Wifi, Smartphone, ArrowDownLeft, Wallet, ChevronRight, Inbox, Tv, Zap } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../services/supabase'
import { PageHeader, StatusBadge, Skeleton, Empty, money } from '../components/ui'

const typeIcon = { airtime: Smartphone, data: Wifi, cable: Tv, electricity: Zap, wallet_funding: ArrowDownLeft }

const filters = [
  { id: 'all', label: 'All' },
  { id: 'airtime', label: 'Airtime' },
  { id: 'data', label: 'Data' },
  { id: 'cable', label: 'Cable' },
  { id: 'electricity', label: 'Power' },
  { id: 'wallet_funding', label: 'Funding' },
]

const formatDate = (d) =>
  new Date(d).toLocaleDateString('en-NG', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })

const Transactions = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    fetchTransactions()
  }, [filter])

  const fetchTransactions = async () => {
    setLoading(true)
    let query = supabase
      .from('transactions')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (filter !== 'all') {
      query = query.eq('type', filter)
    }

    const { data } = await query
    setTransactions(data || [])
    setLoading(false)
  }

  return (
    <div className="mx-auto min-h-screen w-full max-w-[420px] bg-white pb-8">
      <PageHeader title="Transaction history" onBack={() => navigate('/dashboard')} />

      <div className="flex gap-2 overflow-x-auto border-b border-navy-100 bg-white px-4 py-3">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`whitespace-nowrap rounded-full border-0 px-4 py-1.5 text-xs font-semibold transition ${
              filter === f.id ? 'bg-navy-900 text-white' : 'bg-navy-50 text-navy-500 hover:bg-navy-100'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="px-4 pt-4">
        {loading ? (
          <div className="space-y-2.5">
            {[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-[72px] w-full" />)}
          </div>
        ) : transactions.length === 0 ? (
          <div className="mt-4">
            <Empty icon={Inbox} title="No transactions yet" text="Your transaction history will appear here" />
          </div>
        ) : (
          <>
            <p className="mb-3 text-xs text-navy-500">
              {transactions.length} transaction{transactions.length !== 1 ? 's' : ''} found
            </p>
            <div className="space-y-2.5">
              {transactions.map((txn) => {
                const Icon = typeIcon[txn.type] || Wallet
                const credit = txn.type === 'wallet_funding' || (txn.type === 'adjustment' && txn.meta?.direction === 'credit')
                return (
                  <button
                    key={txn.id}
                    type="button"
                    onClick={() => navigate(`/transactions/${txn.id}`)}
                    className="flex w-full items-center gap-3 rounded-2xl border border-navy-100 bg-white p-3.5 text-left shadow-sm transition active:scale-[0.99] hover:border-navy-200"
                  >
                    <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${credit ? 'bg-emerald-50 text-emerald-600' : 'bg-navy-50 text-navy-700'}`}>
                      <Icon size={19} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold text-navy-900">{txn.description}</span>
                      <span className="mt-0.5 block text-[11px] text-navy-500">{formatDate(txn.created_at)}</span>
                      <span className="mt-1 inline-block"><StatusBadge status={txn.status} /></span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className={`block text-[15px] font-bold ${credit ? 'text-emerald-600' : 'text-navy-900'}`}>
                        {credit ? '+' : '-'}{money(txn.amount)}
                      </span>
                      {txn.phone_number && <span className="mt-0.5 block text-[11px] text-navy-400">{txn.phone_number}</span>}
                    </span>
                    <ChevronRight size={16} className="shrink-0 text-navy-300" />
                  </button>
                )
              })}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default Transactions
