import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../services/supabase'
import toast from 'react-hot-toast'
import ProvidersPanel from './ProvidersPanel'
import ApiKeysPanel from './ApiKeysPanel'
import ContactSettingsPanel from './ContactSettingsPanel'
import BillsPanel from './BillsPanel'
import { LayoutDashboard, Receipt, Landmark, Users, Wifi, Plug, Settings, TrendingUp, ShoppingCart, Wallet, ListChecks, Search, Pencil, Trash2, Check, X, Undo2, LogOut, UserRound, Zap, Hand, Gift, Smartphone, Plus, ArrowUpDown } from 'lucide-react'
import { StatusBadge, Empty, Skeleton, money } from '../components/ui'

const SIF_API = 'https://yxevjqjbiyrvteimrbrz.supabase.co/functions/v1/sif-api'
const callAdmin = async (action, data) => {
  const { data: { session } } = await supabase.auth.getSession()
  const res = await fetch(SIF_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
    body: JSON.stringify({ action, data }),
  })
  return res.json()
}

const AdminDashboard = () => {
  const navigate = useNavigate()
  const { profile, logout } = useAuth()
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')

  // Stats
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalTransactions: 0,
    totalWalletBalance: 0,
    todaySales: 0,
    todayTransactions: 0,
    todayProfit: 0,
  })

  // Data
  const [transactions, setTransactions] = useState([])
  const [selectedTxn, setSelectedTxn] = useState(null)
  const [users, setUsers] = useState([])
  const [plans, setPlans] = useState([])
  const [pendingFunding, setPendingFunding] = useState([])
  const [providers, setProviders] = useState([])
  const [routes, setRoutes] = useState([])
  const [pendingDataOrders, setPendingDataOrders] = useState([])

  // Forms
  const [editingPlan, setEditingPlan] = useState(null)
  
  const [newPlan, setNewPlan] = useState({
    network: 'MTN',
    plan_type: 'SME',
    plan_name: '',
    validity: '30 days',
    cost_price: '',
    selling_price: '',
    smeplug_plan_id: '',
    amsdata_plan_id: '',
    selected_provider: 'SMEPlug',
  })

  const [newProvider, setNewProvider] = useState({
    name: '',
    api_url: '',
    api_key: '',
  })

  // Settings
  const [airtimeMargin, setAirtimeMargin] = useState('2')
  const [referralBonus, setReferralBonus] = useState('50')
  const [deliveryMode, setDeliveryMode] = useState('automatic')

  // Search
  const [userSearch, setUserSearch] = useState('')
  const [userSort, setUserSort] = useState('default') // default | high | low

  // Computed
  // SMEPlug is built in, so it is never offered as a custom provider
  const customProviders = providers.filter((p) => String(p.name || '').trim().toLowerCase() !== 'smeplug')
  const filteredUsers = users
    .filter((u) => {
      const search = userSearch.toLowerCase()
      return (
        u.full_name?.toLowerCase().includes(search) ||
        u.email?.toLowerCase().includes(search) ||
        u.phone?.includes(search)
      )
    })
    .sort((a, b) => {
      const x = parseFloat(a.wallet_balance || 0)
      const y = parseFloat(b.wallet_balance || 0)
      if (userSort === 'high') return y - x
      if (userSort === 'low') return x - y
      return 0 // keep the original order
    })

  useEffect(() => {
    if (profile && !profile?.is_admin) {
      navigate('/dashboard')
      return
    }
    fetchStats()
    fetchTransactions()
    fetchUsers()
    fetchPlans()
    fetchPendingFunding()
    fetchProviders()
    fetchRoutes()
    fetchSettings()
    fetchPendingDataOrders()
  }, [profile])

  // ─── Fetch Functions ───────────────────────────────────────────

  const fetchStats = async () => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const { count: totalUsers } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })

    const { data: allWallets } = await supabase
      .from('profiles')
      .select('wallet_balance')

    const { count: totalTransactionsCount } = await supabase
      .from('transactions')
      .select('*', { count: 'exact', head: true })

    const { data: todayAllTxns } = await supabase
      .from('transactions')
      .select('id')
      .gte('created_at', today.toISOString())

    const { data: todaySuccessTxns } = await supabase
      .from('transactions')
      .select('amount, cost_price, type')
      .eq('status', 'success')
      .gte('created_at', today.toISOString())

    const totalWalletBalance = allWallets?.reduce((sum, p) =>
      sum + parseFloat(p.wallet_balance || 0), 0) || 0

    const todaySalesTxns = todaySuccessTxns?.filter(t =>
      t.type === 'airtime' || t.type === 'data') || []

    const todaySales = todaySalesTxns.reduce((sum, t) =>
      sum + parseFloat(t.amount), 0)

    const todayProfit = todaySalesTxns.reduce((sum, t) => {
      if (t.cost_price === null || t.cost_price === undefined) return sum
      return sum + (parseFloat(t.amount) - parseFloat(t.cost_price))
    }, 0)

    const referralCostsToday = todaySuccessTxns?.filter(t => t.type === 'referral_bonus')
      .reduce((sum, t) => sum + parseFloat(t.amount), 0) || 0

    setStats({
      totalUsers: totalUsers || 0,
      totalTransactions: totalTransactionsCount || 0,
      totalWalletBalance,
      todaySales,
      todayTransactions: todayAllTxns?.length || 0,
      todayProfit: todayProfit - referralCostsToday,
    })
    setLoading(false)
  }

  const fetchTransactions = async () => {
    const { data } = await supabase
      .from('transactions')
      .select('*, profiles(full_name, phone, email, wallet_balance)')
      .order('created_at', { ascending: false })
      .limit(50)
    setTransactions(data || [])
  }

  const fetchUsers = async () => {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })
    setUsers(data || [])
  }

  const fetchPlans = async () => {
    const { data } = await supabase
      .from('data_plans')
      .select('*')
      .order('network', { ascending: true })
    setPlans(data || [])
  }

  const fetchPendingFunding = async () => {
    const { data } = await supabase
      .from('transactions')
      .select('*, profiles(full_name, phone, wallet_balance)')
      .eq('type', 'wallet_funding')
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
    setPendingFunding(data || [])
  }

  const fetchProviders = async () => {
    const { data } = await supabase
      .from('providers')
      .select('id, name, api_url, is_active, created_at')
      .order('created_at', { ascending: true })

    setProviders(data || [])
    
  }

  const fetchRoutes = async () => {
    const { data } = await supabase
      .from('provider_routes')
      .select('*, providers(name)')
      .order('network', { ascending: true })
    setRoutes(data || [])
  }

  const fetchSettings = async () => {
    const { data: margin } = await supabase
      .from('app_settings')
      .select('value')
      .eq('key', 'airtime_margin_percent')
      .single()
    if (margin) setAirtimeMargin(margin.value)

    const { data: bonus } = await supabase
      .from('app_settings')
      .select('value')
      .eq('key', 'referral_bonus_amount')
      .single()
    if (bonus) setReferralBonus(bonus.value)

    const { data: mode } = await supabase
      .from('app_settings')
      .select('value')
      .eq('key', 'data_delivery_mode')
      .single()
    if (mode) setDeliveryMode(mode.value)
  }

  const fetchPendingDataOrders = async () => {
    const { data } = await supabase
      .from('transactions')
      .select('*, profiles(full_name, phone, wallet_balance)')
      .in('type', ['data', 'cable', 'electricity'])
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
    setPendingDataOrders(data || [])
  }

  // ─── Action Handlers ───────────────────────────────────────────

  const handleCreditWallet = async (txn) => {
    if (!window.confirm(`Credit ₦${parseFloat(txn.amount).toLocaleString()} to ${txn.profiles?.full_name}?`)) return
    const res = await callAdmin('admin_credit_funding', { txn_id: txn.id }).catch(() => null)
    if (!res?.ok) { toast.error(res?.msg || 'Could not credit the wallet'); fetchPendingFunding(); return }
    toast.success(`₦${parseFloat(txn.amount).toLocaleString()} credited to ${txn.profiles?.full_name}!`)
    fetchPendingFunding()
    fetchStats()
  }

  const handleRejectFunding = async (txnId) => {
    if (!window.confirm('Reject this funding request?')) return
    await supabase.from('transactions').update({ status: 'failed' }).eq('id', txnId)
    toast.success('Funding request rejected')
    fetchPendingFunding()
  }

  const handleAddPlan = async () => {
    const needsSmeId = newPlan.selected_provider === 'SMEPlug'
    if (!newPlan.plan_name || !newPlan.cost_price || !newPlan.selling_price || (needsSmeId && !newPlan.smeplug_plan_id)) {
      toast.error(needsSmeId ? 'Please fill in all fields including the SMEPlug Plan ID' : 'Please fill in name, cost price and selling price')
      return
    }
    const { error } = await supabase.from('data_plans').insert({
      network: newPlan.network,
      plan_type: newPlan.plan_type,
      plan_name: newPlan.plan_name,
      data_size: newPlan.plan_name,
      validity: newPlan.validity,
      cost_price: parseFloat(newPlan.cost_price),
      selling_price: parseFloat(newPlan.selling_price),
      smeplug_plan_id: newPlan.smeplug_plan_id || null,
      amsdata_plan_id: newPlan.amsdata_plan_id || null,
      selected_provider: newPlan.selected_provider || 'SMEPlug',
    })
    if (error) {
      toast.error('Could not add plan')
    } else {
      toast.success('Plan added!')
      setNewPlan({
        network: 'MTN',
        plan_type: 'SME',
        plan_name: '',
        validity: '30 days',
        cost_price: '',
        selling_price: '',
        smeplug_plan_id: '',
        amsdata_plan_id: '',
        selected_provider: 'SMEPlug',
      })
      fetchPlans()
    }
  }

  const handleTogglePlan = async (planId, currentStatus) => {
    await supabase.from('data_plans').update({ is_active: !currentStatus }).eq('id', planId)
    fetchPlans()
    toast.success(`Plan ${!currentStatus ? 'activated' : 'deactivated'}`)
  }

  
  const handleUpdatePlan = async (plan) => {
    const { error } = await supabase.from('data_plans').update({
      plan_name: plan.plan_name,
      validity: plan.validity,
      cost_price: parseFloat(plan.cost_price),
      selling_price: parseFloat(plan.selling_price),
      smeplug_plan_id: plan.smeplug_plan_id || null,
      amsdata_plan_id: plan.amsdata_plan_id || null,
      selected_provider: plan.selected_provider || 'SMEPlug',
    }).eq('id', plan.id)

    if (error) {
      toast.error('Could not update plan')
    } else {
      toast.success('Plan updated!')
      setEditingPlan(null)
      fetchPlans()
    }
  }


  const handleDeletePlan = async (planId) => {
    if (!window.confirm('Are you sure you want to delete this plan?')) return
    const { error } = await supabase.from('data_plans').delete().eq('id', planId)
    if (error) {
      toast.error('Could not delete plan')
    } else {
      toast.success('Plan deleted!')
      fetchPlans()
    }
  }

  const handleUpdateRoute = async (routeId, providerId) => {
    await supabase.from('provider_routes').update({ provider_id: providerId }).eq('id', routeId)
    toast.success('Route updated!')
    fetchRoutes()
  }

  const handleUpdateAirtimeMargin = async () => {
    if (!airtimeMargin || isNaN(parseFloat(airtimeMargin))) {
      toast.error('Enter a valid number')
      return
    }
    const { error } = await supabase.from('app_settings')
      .update({ value: airtimeMargin, updated_at: new Date().toISOString() })
      .eq('key', 'airtime_margin_percent')
    if (error) { toast.error('Could not update margin') }
    else { toast.success('Airtime margin updated!') }
  }

  const handleUpdateReferralBonus = async () => {
    if (!referralBonus || isNaN(parseFloat(referralBonus))) {
      toast.error('Enter a valid number')
      return
    }
    const { error } = await supabase.from('app_settings')
      .update({ value: referralBonus, updated_at: new Date().toISOString() })
      .eq('key', 'referral_bonus_amount')
    if (error) { toast.error('Could not update bonus') }
    else { toast.success('Referral bonus updated!') }
  }

  const handleUpdateDeliveryMode = async (mode) => {
    const { error } = await supabase.from('app_settings')
      .update({ value: mode })
      .eq('key', 'data_delivery_mode')
    if (error) {
      toast.error('Could not update mode')
    } else {
      setDeliveryMode(mode)
      toast.success(`Switched to ${mode} mode!`)
      fetchPendingDataOrders()
    }
  }

  const handleMarkDataSuccess = async (txn) => {
    if (!window.confirm(`Mark this data order as successful for ${txn.profiles?.full_name}?`)) return
    await supabase.from('transactions').update({ status: 'success' }).eq('id', txn.id)
    toast.success('Transaction marked as successful!')
    fetchPendingDataOrders()
    fetchStats()
  }

  const handleRefundAndFail = async (txn) => {
    if (!window.confirm(`Refund ₦${parseFloat(txn.amount).toLocaleString()} to ${txn.profiles?.full_name} and mark as failed?`)) return
    const res = await callAdmin('admin_refund_order', { txn_id: txn.id }).catch(() => null)
    if (!res?.ok) { toast.error(res?.msg || 'Could not refund this order'); fetchPendingDataOrders(); return }
    toast.success(`₦${parseFloat(txn.amount).toLocaleString()} refunded to ${txn.profiles?.full_name}!`)
    fetchPendingDataOrders()
    fetchStats()
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  // ─── Helpers ───────────────────────────────────────────────────

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-NG', {
      day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
    })
  }

  // ─── Tabs ──────────────────────────────────────────────────────

  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transactions', icon: Receipt },
    { id: 'funding', label: 'Funding', icon: Landmark },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'plans', label: 'Data Plans', icon: Wifi },
    { id: 'providers', label: 'Providers', icon: Plug },
    { id: 'settings', label: 'Settings', icon: Settings },
  ]

  // shared class strings
  const card = 'rounded-2xl border border-navy-100 bg-white p-4 shadow-sm'
  const panel = 'rounded-2xl border border-navy-100 bg-navy-50/70 p-4'
  const h3 = 'text-sm font-bold text-navy-900'
  const muted = 'text-xs text-navy-500'
  const softBtn = 'rounded-lg border border-navy-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 transition hover:bg-navy-50 active:scale-95'
  const goodBtn = 'flex flex-1 items-center justify-center gap-1.5 rounded-xl border-0 bg-emerald-50 py-2.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 active:scale-95'
  const badBtn = 'flex flex-1 items-center justify-center gap-1.5 rounded-xl border-0 bg-red-50 py-2.5 text-xs font-bold text-red-700 transition hover:bg-red-100 active:scale-95'

  if (loading) {
    return (
      <div className="mx-auto min-h-screen w-full max-w-3xl bg-white">
        <div className="bg-navy-900 px-5 pb-8 pt-6">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-white/15 text-sm font-extrabold tracking-widest text-white">SIF</div>
            <div className="space-y-2">
              <div className="h-3.5 w-32 animate-pulse rounded-full bg-white/20" />
              <div className="h-2.5 w-20 animate-pulse rounded-full bg-white/10" />
            </div>
          </div>
        </div>
        <div className="-mt-4 flex gap-2 overflow-hidden px-4">
          {[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-10 w-24 shrink-0 rounded-xl" />)}
        </div>
        <div className="grid grid-cols-2 gap-3 p-4">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24 w-full" />)}
        </div>
        <div className="space-y-2.5 px-4">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto min-h-screen w-full max-w-3xl bg-white">

      {/* Header */}
      <header className="flex items-center justify-between bg-navy-900 px-5 py-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-navy-300">Admin panel</p>
          <h2 className="text-lg font-bold text-white">SIF Dashboard</h2>
        </div>
        <div className="flex gap-2">
          <button onClick={() => navigate('/dashboard')} className="flex items-center gap-1.5 rounded-lg border-0 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20">
            <UserRound size={14} /> My account
          </button>
          <button onClick={handleLogout} className="flex items-center gap-1.5 rounded-lg border border-white/25 bg-transparent px-3 py-2 text-xs font-semibold text-navy-200 transition hover:bg-white/10">
            <LogOut size={14} /> Logout
          </button>
        </div>
      </header>

      {/* Tabs */}
      <nav className="sticky top-0 z-40 flex overflow-x-auto border-b border-navy-100 bg-white">
        {tabs.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id
          return (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex shrink-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap border-0 border-b-[3px] bg-transparent px-4 py-3 text-xs font-semibold transition ${active ? 'border-navy-900 text-navy-900' : 'border-transparent text-navy-400 hover:text-navy-700'}`}
              style={{ borderBottomStyle: 'solid' }}
            >
              <Icon size={15} /> {label}
            </button>
          )
        })}
      </nav>

      <div className="p-4 pb-10">

        {/* ── OVERVIEW ── */}
        {activeTab === 'overview' && (
          <>
            <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                { label: 'Total users', value: stats.totalUsers, icon: Users },
                { label: 'Total transactions', value: stats.totalTransactions, icon: Receipt },
                { label: 'Total wallet balance', value: `₦${stats.totalWalletBalance.toLocaleString()}`, icon: Wallet },
                { label: "Today's profit", value: `₦${Math.max(0, stats.todayProfit).toLocaleString()}`, icon: TrendingUp, good: true },
                { label: "Today's sales", value: `₦${stats.todaySales.toLocaleString()}`, icon: ShoppingCart },
                { label: "Today's transactions", value: stats.todayTransactions, icon: ListChecks },
              ].map(({ label, value, icon: Icon, good }) => (
                <div key={label} className={card}>
                  <span className={`mb-3 grid h-9 w-9 place-items-center rounded-xl ${good ? 'bg-emerald-50 text-emerald-600' : 'bg-navy-50 text-navy-700'}`}>
                    <Icon size={18} />
                  </span>
                  <p className="text-xl font-extrabold tracking-tight text-navy-900">{value}</p>
                  <p className="mt-0.5 text-[11px] font-medium text-navy-500">{label}</p>
                </div>
              ))}
            </div>

            <h3 className={`${h3} mb-3`}>Recent transactions</h3>
            <div className="space-y-2">
              {transactions.slice(0, 5).map((txn) => (
                <button key={txn.id} onClick={() => setSelectedTxn(txn)} className={`${card} flex w-full items-center justify-between text-left transition hover:bg-navy-50`}>
                  <span>
                    <span className="block text-[13px] font-semibold text-navy-900">{txn.profiles?.full_name || 'User'}</span>
                    <span className="block text-xs text-navy-500">{txn.description}</span>
                    <span className="block text-[11px] text-navy-400">{formatDate(txn.created_at)}</span>
                  </span>
                  <span className="flex flex-col items-end gap-1">
                    <span className="text-sm font-bold text-navy-900">{money(txn.amount)}</span>
                    <StatusBadge status={txn.status} />
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        {/* ── TRANSACTIONS ── */}
        {activeTab === 'transactions' && (
          <>
            <p className={`${muted} mb-3`}>{transactions.length} transactions</p>
            <div className="space-y-2">
              {transactions.map((txn) => (
                <button key={txn.id} onClick={() => setSelectedTxn(txn)} className={`${card} block w-full text-left transition hover:bg-navy-50`}>
                  <span className="mb-1 flex items-center justify-between">
                    <span className="text-[13px] font-semibold text-navy-900">{txn.profiles?.full_name || 'User'}</span>
                    <span className="text-sm font-bold text-navy-900">{money(txn.amount)}</span>
                  </span>
                  <span className="flex items-center justify-between">
                    <span>
                      <span className="block text-xs text-navy-500">{txn.description}</span>
                      <span className="block text-[11px] text-navy-400">{formatDate(txn.created_at)}</span>
                    </span>
                    <StatusBadge status={txn.status} />
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        {/* ── FUNDING ── */}
        {activeTab === 'funding' && (
          <>
            <p className={`${muted} mb-3`}>
              {pendingFunding.length} pending funding request{pendingFunding.length !== 1 ? 's' : ''}
            </p>
            {pendingFunding.length === 0 ? (
              <Empty icon={Check} title="All caught up" text="No pending funding requests" />
            ) : (
              <div className="space-y-3">
                {pendingFunding.map((txn) => (
                  <div key={txn.id} className={card}>
                    <div className="mb-3 flex justify-between">
                      <div>
                        <p className="text-[13px] font-bold text-navy-900">{txn.profiles?.full_name}</p>
                        <p className="text-xs text-navy-500">{txn.profiles?.phone}</p>
                        <p className="text-[11px] text-navy-400">{formatDate(txn.created_at)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-extrabold text-navy-900">{money(txn.amount)}</p>
                        <p className="text-[11px] text-navy-500">Balance: {money(txn.profiles?.wallet_balance)}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => handleCreditWallet(txn)} className={goodBtn}><Check size={15} /> Credit wallet</button>
                      <button onClick={() => handleRejectFunding(txn.id)} className={badBtn}><X size={15} /> Reject</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ── USERS ── */}
        {activeTab === 'users' && (
          <>
            <div className="relative mb-3">
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-400" />
              <input
                type="text"
                placeholder="Search by name, email or phone"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full rounded-xl border border-navy-200 bg-white py-3 pl-10 pr-4 text-sm text-navy-900 outline-none transition focus:border-navy-900 focus:ring-4 focus:ring-navy-900/10"
              />
            </div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className={muted}>{filteredUsers.length} of {users.length} users</p>
              <button
                type="button"
                onClick={() => setUserSort(userSort === 'default' ? 'high' : userSort === 'high' ? 'low' : 'default')}
                className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                  userSort === 'default' ? 'border-navy-200 bg-white text-navy-900 hover:bg-navy-50' : 'border-navy-900 bg-navy-900 text-white'
                }`}
              >
                <ArrowUpDown size={13} />
                {userSort === 'high' ? 'Balance: high to low' : userSort === 'low' ? 'Balance: low to high' : 'Sort by balance'}
              </button>
            </div>
            <div className="space-y-2">
              {filteredUsers.map((u) => (
                <div key={u.id} className={`${card} flex items-center justify-between`}>
                  <div className="flex items-center gap-3">
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-navy-900 text-sm font-bold text-white">
                      {u.full_name?.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-navy-900">{u.full_name}</p>
                      <p className="text-xs text-navy-500">{u.phone}</p>
                      <p className="truncate text-[11px] text-navy-400">{u.email}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-navy-900">{money(u.wallet_balance)}</p>
                    <p className="text-[11px] text-navy-400">Balance</p>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ── DATA PLANS ── */}
        {activeTab === 'plans' && (
          <>
            <div className={`${panel} mb-6`}>
              <h3 className={`${h3} mb-4 flex items-center gap-2`}><Plus size={16} /> Add new plan</h3>
              <div className="input-group">
                <label>Network</label>
                <select value={newPlan.network} onChange={(e) => setNewPlan({ ...newPlan, network: e.target.value })}>
                  <option>MTN</option>
                  <option>Airtel</option>
                  <option>Glo</option>
                  <option>9mobile</option>
                </select>
              </div>
              {newPlan.network === 'MTN' && (
                <div className="input-group">
                  <label>Plan Type</label>
                  <select value={newPlan.plan_type} onChange={(e) => setNewPlan({ ...newPlan, plan_type: e.target.value })}>
                    <option value="SME">SME</option>
                    <option value="Gifting">Gifting</option>
                    <option value="Data Share">Data Share</option>
                  </select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-x-3">
                <div className="input-group">
                  <label>Plan Name</label>
                  <input type="text" placeholder="e.g. 1GB" value={newPlan.plan_name} onChange={(e) => setNewPlan({ ...newPlan, plan_name: e.target.value })} />
                </div>
                <div className="input-group">
                  <label>Validity</label>
                  <input type="text" placeholder="e.g. 30 days" value={newPlan.validity} onChange={(e) => setNewPlan({ ...newPlan, validity: e.target.value })} />
                </div>
                <div className="input-group">
                  <label>Cost Price (₦)</label>
                  <input type="number" placeholder="Your cost" value={newPlan.cost_price} onChange={(e) => setNewPlan({ ...newPlan, cost_price: e.target.value })} />
                </div>
                <div className="input-group">
                  <label>Selling Price (₦)</label>
                  <input type="number" placeholder="Customer pays" value={newPlan.selling_price} onChange={(e) => setNewPlan({ ...newPlan, selling_price: e.target.value })} />
                </div>
              </div>

              <div className="input-group">
                <label>API Provider for This Plan</label>
                <select
                  value={newPlan.selected_provider}
                  onChange={(e) => setNewPlan({ ...newPlan, selected_provider: e.target.value })}
                >
                  <option value="SMEPlug">SMEPlug</option>
                  {customProviders.filter((p) => p.is_active).map((p) => (
                    <option key={p.id} value={p.name}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div className="input-group">
                <label>SMEPlug Plan ID</label>
                <input type="text" placeholder="e.g. 173" value={newPlan.smeplug_plan_id} onChange={(e) => setNewPlan({ ...newPlan, smeplug_plan_id: e.target.value })} />
              </div>

              <p className={`${muted} mb-4`}>Plan IDs for other providers are set in Providers → Plan IDs.</p>

              <button className="btn-primary" onClick={handleAddPlan}>Add plan</button>
            </div>

            <h3 className={`${h3} mb-3`}>Existing plans ({plans.length})</h3>
            <div className="space-y-2">
              {plans.map((plan) => (
                <div key={plan.id} className={card}>
                  {editingPlan?.id !== plan.id ? (
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-navy-900">
                          {plan.network} — {plan.plan_name} {plan.plan_type ? `(${plan.plan_type})` : ''}
                        </p>
                        <p className="text-xs text-navy-500">Cost ₦{plan.cost_price} → Sell ₦{plan.selling_price}</p>
                        <p className="text-[11px] text-navy-400">
                          {plan.validity} • {plan.selected_provider || 'SMEPlug'}{plan.smeplug_plan_id ? ` • ID ${plan.smeplug_plan_id}` : ''}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <button
                          onClick={() => handleTogglePlan(plan.id, plan.is_active)}
                          className={`rounded-full border-0 px-3 py-1 text-[11px] font-bold ${plan.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}
                        >
                          {plan.is_active ? 'Active' : 'Inactive'}
                        </button>
                        <div className="flex gap-1.5">
                          <button onClick={() => setEditingPlan(plan)} className={`${softBtn} flex items-center gap-1`}><Pencil size={12} /> Edit</button>
                          <button onClick={() => handleDeletePlan(plan.id)} className="grid place-items-center rounded-lg border-0 bg-red-50 px-2.5 text-red-700 transition hover:bg-red-100 active:scale-95"><Trash2 size={14} /></button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <p className="mb-3 text-[13px] font-semibold text-navy-900">Editing: {plan.network} — {plan.plan_name}</p>
                      <div className="grid grid-cols-2 gap-x-3">
                        <div className="input-group"><label>Plan Name</label><input type="text" value={editingPlan.plan_name} onChange={(e) => setEditingPlan({ ...editingPlan, plan_name: e.target.value })} /></div>
                        <div className="input-group"><label>Validity</label><input type="text" value={editingPlan.validity} onChange={(e) => setEditingPlan({ ...editingPlan, validity: e.target.value })} /></div>
                        <div className="input-group"><label>Cost Price (₦)</label><input type="number" value={editingPlan.cost_price} onChange={(e) => setEditingPlan({ ...editingPlan, cost_price: e.target.value })} /></div>
                        <div className="input-group"><label>Selling Price (₦)</label><input type="number" value={editingPlan.selling_price} onChange={(e) => setEditingPlan({ ...editingPlan, selling_price: e.target.value })} /></div>
                      </div>

                      <div className="input-group">
                        <label>SMEPlug Plan ID</label>
                        <input type="text" value={editingPlan.smeplug_plan_id || ''} onChange={(e) => setEditingPlan({ ...editingPlan, smeplug_plan_id: e.target.value })} />
                      </div>

                      <p className={`${muted} mb-4`}>Plan IDs for other providers are set in Providers → Plan IDs.</p>

                      <div className="input-group">
                        <label>API Provider for This Plan</label>
                        <select
                          value={editingPlan.selected_provider || 'SMEPlug'}
                          onChange={(e) => setEditingPlan({ ...editingPlan, selected_provider: e.target.value })}
                        >
                          <option value="SMEPlug">SMEPlug</option>
                          {customProviders.filter((p) => p.is_active).map((p) => (
                            <option key={p.id} value={p.name}>{p.name}</option>
                          ))}
                        </select>
                      </div>

                      <div className="flex gap-2">
                        <button className="btn-primary flex-1" onClick={() => handleUpdatePlan(editingPlan)}>Save changes</button>
                        <button onClick={() => setEditingPlan(null)} className="flex-1 rounded-xl border border-navy-200 bg-white py-3.5 text-sm font-semibold text-navy-900 transition hover:bg-navy-50">Cancel</button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        {/* ── PROVIDERS ── */}
        {activeTab === 'providers' && (
          <>
            <ProvidersPanel plans={plans} onChanged={fetchProviders} />

            <h3 className={`${h3} mb-1 mt-2`}>Provider routing</h3>
            <p className={`${muted} mb-3`}>Set which provider handles each network and data type</p>
            <div className="space-y-2">
              {routes.map((route) => (
                <div key={route.id} className={`${card} flex items-center justify-between`}>
                  <div>
                    <p className="text-[13px] font-semibold text-navy-900">{route.network} — {route.plan_type}</p>
                    <p className="text-[11px] text-navy-500">Current: {route.providers?.name}</p>
                  </div>
                  <select
                    value={route.provider_id}
                    onChange={(e) => handleUpdateRoute(route.id, e.target.value)}
                    className="rounded-lg border border-navy-200 bg-white px-3 py-2 text-xs text-navy-900 outline-none focus:border-navy-900"
                  >
                    {providers.map((p) => (<option key={p.id} value={p.id}>{p.name}</option>))}
                  </select>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ── SETTINGS ── */}
        {activeTab === 'settings' && (
          <div className="space-y-4">
            <ContactSettingsPanel />

            <BillsPanel />

            <ApiKeysPanel />

            {/* Data Delivery Mode */}
            <div className={panel}>
              <h3 className={`${h3} mb-1 flex items-center gap-2`}><Wifi size={16} /> Data delivery mode</h3>
              <p className={`${muted} mb-4`}>Switch between automatic (provider API) and manual (you share data yourself) delivery.</p>
              <div className="mb-3 grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleUpdateDeliveryMode('automatic')}
                  className={`rounded-xl border-2 border-navy-900 p-3.5 text-sm font-bold transition active:scale-[0.98] ${deliveryMode === 'automatic' ? 'bg-navy-900 text-white' : 'bg-white text-navy-900'}`}
                >
                  <Zap size={18} className="mx-auto mb-1" />
                  Automatic
                  <span className="mt-1 block text-[10px] font-normal opacity-80">Provider handles delivery</span>
                </button>
                <button
                  onClick={() => handleUpdateDeliveryMode('manual')}
                  className={`rounded-xl border-2 border-red-600 p-3.5 text-sm font-bold transition active:scale-[0.98] ${deliveryMode === 'manual' ? 'bg-red-600 text-white' : 'bg-white text-red-600'}`}
                >
                  <Hand size={18} className="mx-auto mb-1" />
                  Manual
                  <span className="mt-1 block text-[10px] font-normal opacity-80">You share data manually</span>
                </button>
              </div>
              <div className={`rounded-xl p-3 text-xs font-semibold ${deliveryMode === 'manual' ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
                {deliveryMode === 'manual'
                  ? 'Manual mode — you must share data manually for every order'
                  : 'Automatic mode — your providers handle all deliveries'}
              </div>
            </div>

            {/* Pending Data Orders — manual mode only */}
            {deliveryMode === 'manual' && (
              <div className={panel}>
                <h3 className={`${h3} mb-3`}>Pending data orders ({pendingDataOrders.length})</h3>
                {pendingDataOrders.length === 0 ? (
                  <Empty icon={Check} title="No pending data orders" />
                ) : (
                  <div className="space-y-3">
                    {pendingDataOrders.map((txn) => (
                      <div key={txn.id} className={card}>
                        <div className="mb-3 flex justify-between">
                          <div>
                            <p className="text-[13px] font-bold text-navy-900">{txn.profiles?.full_name}</p>
                            <p className="text-xs text-navy-500">{txn.profiles?.phone}</p>
                            <p className="text-xs text-navy-500">{txn.description}</p>
                            <p className="text-[11px] text-navy-400">{formatDate(txn.created_at)}</p>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            <p className="text-lg font-extrabold text-navy-900">{money(txn.amount)}</p>
                            <StatusBadge status="pending" />
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => handleMarkDataSuccess(txn)} className={goodBtn}><Check size={15} /> Mark successful</button>
                          <button onClick={() => handleRefundAndFail(txn)} className={badBtn}><Undo2 size={15} /> Refund & fail</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Airtime Margin */}
            <div className={panel}>
              <h3 className={`${h3} mb-1 flex items-center gap-2`}><Smartphone size={16} /> Airtime profit margin</h3>
              <p className={`${muted} mb-4`}>The % profit earned on every airtime sale. Used to calculate today's profit.</p>
              <div className="input-group">
                <label>Margin percentage (%)</label>
                <input type="number" step="0.1" placeholder="e.g. 2" value={airtimeMargin} onChange={(e) => setAirtimeMargin(e.target.value)} />
              </div>
              <p className={`${muted} mb-4`}>Example: 2% margin on ₦1,000 airtime = ₦20 profit</p>
              <button className="btn-primary" onClick={handleUpdateAirtimeMargin}>Save margin</button>
            </div>

            {/* Referral Bonus */}
            <div className={panel}>
              <h3 className={`${h3} mb-1 flex items-center gap-2`}><Gift size={16} /> Referral bonus amount</h3>
              <p className={`${muted} mb-4`}>What a user earns when their referred friend makes a first purchase.</p>
              <div className="input-group">
                <label>Bonus amount (₦)</label>
                <input type="number" placeholder="e.g. 50" value={referralBonus} onChange={(e) => setReferralBonus(e.target.value)} />
              </div>
              <button className="btn-primary" onClick={handleUpdateReferralBonus}>Save bonus amount</button>
            </div>
          </div>
        )}
      </div>

      {/* ── TRANSACTION DETAILS (opens when a transaction is tapped) ── */}
      {selectedTxn && (() => {
        const t = selectedTxn
        const isFunding = t.type === 'wallet_funding'
        const hasCost = !isFunding && t.cost_price !== null && t.cost_price !== undefined && parseFloat(t.cost_price) > 0
        const profit = hasCost ? parseFloat(t.amount) - parseFloat(t.cost_price) : null
        const rows = [
          { label: 'Customer', value: t.profiles?.full_name || 'User' },
          t.profiles?.phone && { label: 'Customer phone', value: t.profiles.phone },
          t.profiles?.email && { label: 'Customer email', value: t.profiles.email },
          t.profiles?.wallet_balance !== undefined && { label: 'Wallet balance now', value: money(t.profiles.wallet_balance) },
          { label: 'Type', value: t.type },
          t.network && { label: 'Network', value: t.network },
          t.phone_number && { label: 'Sent to', value: t.phone_number },
          { label: 'Description', value: t.description },
          hasCost && { label: 'Cost price', value: money(t.cost_price) },
          hasCost && { label: 'Profit', value: money(profit) },
          { label: 'Date & time', value: new Date(t.created_at).toLocaleString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) },
          { label: 'Reference', value: t.reference },
          { label: 'Transaction ID', value: t.id },
        ].filter(Boolean)
        const closeAndRefresh = () => { setSelectedTxn(null); fetchTransactions() }

        return (
          <div onClick={() => setSelectedTxn(null)} className="fixed inset-0 z-[1000] flex items-end justify-center bg-navy-950/60 backdrop-blur-sm sm:items-center">
            <div onClick={(e) => e.stopPropagation()} className="max-h-[88vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-bold text-navy-900">Transaction details</h3>
                <button onClick={() => setSelectedTxn(null)} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-full border-0 bg-navy-50 text-navy-500 hover:bg-navy-100"><X size={16} /></button>
              </div>

              <div className="mb-5 text-center">
                <p className="text-3xl font-extrabold tracking-tight text-navy-900">{isFunding ? '+' : '-'}{money(t.amount)}</p>
                <div className="mt-2"><StatusBadge status={t.status} /></div>
              </div>

              <div className="mb-4 divide-y divide-navy-100 rounded-2xl border border-navy-100 bg-navy-50/60 px-4">
                {rows.map((row) => (
                  <div key={row.label} className="flex justify-between gap-4 py-2.5">
                    <span className="shrink-0 text-xs text-navy-500">{row.label}</span>
                    <span className="break-all text-right text-xs font-semibold text-navy-900">{row.value}</span>
                  </div>
                ))}
              </div>

              {t.type === 'data' && t.status === 'pending' && (
                <div className="flex gap-2">
                  <button onClick={async () => { await handleMarkDataSuccess(t); closeAndRefresh() }} className={goodBtn}><Check size={15} /> Mark delivered</button>
                  <button onClick={async () => { await handleRefundAndFail(t); closeAndRefresh() }} className={badBtn}><Undo2 size={15} /> Refund & fail</button>
                </div>
              )}
            </div>
          </div>
        )
      })()}
    </div>
  )
}

export default AdminDashboard
