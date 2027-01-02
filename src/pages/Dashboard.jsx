import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../services/supabase'
import { callApi } from '../services/api'
import toast from 'react-hot-toast'
import { Smartphone, Wifi, Tv, Zap, Banknote, Wallet, History, LogOut, Copy, Eye, EyeOff, ArrowDownLeft, ChevronRight, Landmark, Plus, Receipt } from 'lucide-react'
import BottomNav from '../components/BottomNav'
import { StatusBadge, Skeleton, Empty, money } from '../components/ui'

const Dashboard = () => {
  const { user, profile, logout, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [showBalance, setShowBalance] = useState(true)

  useEffect(() => {
    if (!user) {
      navigate('/login')
      return
    }
    refreshProfile()
    fetchRecentTransactions()
  }, [user])

  useEffect(() => {
    // Only redirect admin to admin panel if they just logged in (not when manually navigating here)
    const cameFromLogin = sessionStorage.getItem('justLoggedIn')
    if (profile?.is_admin && cameFromLogin) {
      sessionStorage.removeItem('justLoggedIn')
      navigate('/admin')
    }
  }, [profile])

  useEffect(() => {
    if (profile && !profile?.virtual_account_number) {
      autoCreateVirtualAccount()
    }
  }, [profile])
  // Paga account (Aspfiy): created automatically once, the first time the dashboard opens
  const aspTried = useRef(false)
  useEffect(() => {
    if (profile && !profile.aspfiy_account_number && !aspTried.current) {
      aspTried.current = true
      callApi('create_aspfiy_account', {})
        .then((r) => { if (r?.status === 'success') refreshProfile() })
        .catch(() => {})
    }
  }, [profile])

  const autoCreateVirtualAccount = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()

      const response = await fetch('https://jsbeuqdwmokmcxywdjzn.supabase.co/functions/v1/sif-api', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({
          action: 'create_virtual_account',
          data: {
            email: profile?.email || user?.email,
            name: profile?.full_name,
            phone: profile?.phone,
          }
        })
      })

      const result = await response.json()
      console.log('Auto virtual account result:', result)

      if (result?.status === 'success' && result?.bankAccounts?.length > 0) {
        const account = result.bankAccounts[0]
        await supabase
          .from('profiles')
          .update({
            virtual_account_number: account.accountNumber,
            virtual_account_bank: account.bankName,
            virtual_account_name: account.accountName,
          })
          .eq('id', user.id)

        await refreshProfile()
        console.log('✅ Virtual account auto-created successfully')
      } else {
        console.log('⚠️ Auto virtual account creation needs KYC or failed - will prompt on Fund Wallet')
      }
    } catch (error) {
      console.log('Auto virtual account error (silent):', error)
    }
  }

  const fetchRecentTransactions = async () => {
    const { data } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(5)
    setTransactions(data || [])
    setLoading(false)
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const greeting = () => {
    const h = new Date().getHours()
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
  }

  const firstName = profile?.full_name?.split(' ')[0] || 'User'

  const quickActions = [
    { icon: Smartphone, label: 'Airtime', path: '/buy-airtime' },
    { icon: Wifi, label: 'Data', path: '/buy-data' },
    { icon: Wallet, label: 'Fund', path: '/fund-wallet' },
    { icon: History, label: 'History', path: '/transactions' },
  ]

  const moreServices = [
    { icon: Tv, label: 'Cable TV', path: '/cable-tv' },
    { icon: Zap, label: 'Electricity', path: '/electricity' },
    { icon: Banknote, label: 'Airtime 2 Cash', path: '/airtime-to-cash' },
  ]

  const txnIcon = (type) => (type === 'airtime' ? Smartphone : type === 'data' ? Wifi : type === 'cable' ? Tv : type === 'electricity' ? Zap : ArrowDownLeft)

  return (
    <div className="mx-auto min-h-screen w-full max-w-[420px] bg-white pb-24">

      {/* Header */}
      <header className="flex items-center justify-between px-5 pb-4 pt-6">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-full bg-navy-900 text-base font-bold text-white">
            {firstName.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="text-xs text-navy-500">{greeting()}</p>
            <h2 className="text-base font-bold text-navy-900">{firstName} 👋</h2>
          </div>
        </div>
        <button
          onClick={handleLogout}
          aria-label="Log out"
          className="grid h-10 w-10 place-items-center rounded-full border border-navy-100 bg-white text-navy-500 transition hover:bg-navy-50 active:scale-95"
        >
          <LogOut size={18} />
        </button>
      </header>

      <main className="px-5">

        {/* Wallet card */}
        <section className="rounded-3xl bg-linear-to-br from-navy-900 to-navy-700 p-5 text-white shadow-xl shadow-navy-900/25">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-navy-300">Wallet balance</p>
            <button
              onClick={() => setShowBalance(!showBalance)}
              aria-label={showBalance ? 'Hide balance' : 'Show balance'}
              className="rounded-full border-0 bg-white/10 p-1.5 text-navy-200 transition hover:bg-white/20"
            >
              {showBalance ? <Eye size={15} /> : <EyeOff size={15} />}
            </button>
          </div>

          <h1 className="mb-5 mt-1 text-[32px] font-extrabold tracking-tight">
            {showBalance
              ? `₦${parseFloat(profile?.wallet_balance || 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`
              : '₦ ••••••'}
          </h1>

          {profile?.aspfiy_account_number && (
            <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl bg-white/10 px-4 py-3">
              <div className="min-w-0">
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-navy-300">
                  Your Paga account
                </p>
                <p className="text-lg font-bold tracking-wider">{profile.aspfiy_account_number}</p>
                <p className="truncate text-[11px] text-navy-300">
                  {profile.aspfiy_account_name} • {profile.aspfiy_account_bank}
                </p>
              </div>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(profile.aspfiy_account_number)
                  toast.success('Account number copied!')
                }}
                className="flex shrink-0 items-center gap-1.5 rounded-xl border-0 bg-white/15 px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-white/25 active:scale-95"
              >
                <Copy size={13} /> Copy
              </button>
            </div>
          )}

          {profile?.virtual_account_number ? (
            <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl bg-white/10 px-4 py-3">
              <div className="min-w-0">
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-navy-300">
                  Your PalmPay account
                </p>
                <p className="text-lg font-bold tracking-wider">{profile.virtual_account_number}</p>
                <p className="truncate text-[11px] text-navy-300">
                  {profile.virtual_account_name} • {profile.virtual_account_bank}
                </p>
              </div>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(profile.virtual_account_number)
                  toast.success('Account number copied!')
                }}
                className="flex shrink-0 items-center gap-1.5 rounded-xl border-0 bg-white/15 px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-white/25 active:scale-95"
              >
                <Copy size={13} /> Copy
              </button>
            </div>
          ) : (
            <button
              onClick={() => navigate('/fund-wallet')}
              className="mb-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-white/30 bg-white/5 px-4 py-3 text-xs text-navy-200"
            >
              <Landmark size={15} /> Tap to set up your PalmPay account
            </button>
          )}

          <button
            onClick={() => navigate('/fund-wallet')}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border-0 bg-white py-3 text-sm font-bold text-navy-900 transition active:scale-[0.98]"
          >
            <Plus size={16} strokeWidth={2.6} /> Fund wallet
          </button>
        </section>

        {/* Quick actions */}
        <h3 className="mb-3 mt-6 text-sm font-bold text-navy-900">Quick actions</h3>
        <div className="grid grid-cols-4 gap-3">
          {quickActions.map(({ icon: Icon, label, path }) => (
            <button
              key={label}
              onClick={() => navigate(path)}
              className="flex flex-col items-center gap-2 border-0 bg-transparent transition active:scale-95"
            >
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-navy-50 text-navy-900 ring-1 ring-navy-100">
                <Icon size={24} strokeWidth={1.9} />
              </span>
              <span className="text-[11px] font-semibold text-navy-900">{label}</span>
            </button>
          ))}
        </div>

        {/* More services */}
        <h3 className="mb-3 mt-6 text-sm font-bold text-navy-900">More services</h3>
        <div className="grid grid-cols-3 gap-3">
          {moreServices.map(({ icon: Icon, label, path }) => (
            <button
              key={label}
              onClick={() => navigate(path)}
              className="flex flex-col items-center gap-2 rounded-2xl border border-navy-100 bg-white px-2 py-4 shadow-sm transition active:scale-95 hover:border-navy-200"
            >
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-navy-900 text-white">
                <Icon size={22} strokeWidth={1.9} />
              </span>
              <span className="text-[11px] font-semibold text-navy-900">{label}</span>
            </button>
          ))}
        </div>

        {/* Recent transactions */}
        <div className="mb-2 mt-7 flex items-center justify-between">
          <h3 className="text-sm font-bold text-navy-900">Recent transactions</h3>
          <button
            onClick={() => navigate('/transactions')}
            className="flex items-center gap-0.5 border-0 bg-transparent text-xs font-semibold text-navy-500"
          >
            See all <ChevronRight size={14} />
          </button>
        </div>

        {loading ? (
          <div className="space-y-4 py-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-2/3" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <Empty icon={Receipt} title="No transactions yet" text="Buy airtime or data to get started." />
        ) : (
          <div className="divide-y divide-navy-100">
            {transactions.map((txn) => {
              const Icon = txnIcon(txn.type)
              const isFunding = txn.type === 'wallet_funding'
              return (
                <button
                  key={txn.id}
                  onClick={() => navigate(`/transactions/${txn.id}`)}
                  className="flex w-full items-center gap-3 border-0 bg-transparent py-3 text-left transition active:bg-navy-50"
                >
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${isFunding ? 'bg-emerald-50 text-emerald-600' : 'bg-navy-50 text-navy-700'}`}>
                    <Icon size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-navy-900">{txn.description}</span>
                    <span className="block text-[11px] text-navy-500">
                      {new Date(txn.created_at).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </span>
                  <span className="flex flex-col items-end gap-1">
                    <span className={`text-[13px] font-bold ${isFunding ? 'text-emerald-600' : 'text-navy-900'}`}>
                      {isFunding ? '+' : '-'}{money(txn.amount)}
                    </span>
                    <StatusBadge status={txn.status} />
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  )
}

export default Dashboard
