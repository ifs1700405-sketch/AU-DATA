import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../services/supabase'
import toast from 'react-hot-toast'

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
    ridamsub_plan_id: '',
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

  // Computed
  const filteredUsers = users.filter((u) => {
    const search = userSearch.toLowerCase()
    return (
      u.full_name?.toLowerCase().includes(search) ||
      u.email?.toLowerCase().includes(search) ||
      u.phone?.includes(search)
    )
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
      .eq('type', 'data')
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
    setPendingDataOrders(data || [])
  }

  // ─── Action Handlers ───────────────────────────────────────────

  const handleCreditWallet = async (txn) => {
    if (!window.confirm(`Credit ₦${parseFloat(txn.amount).toLocaleString()} to ${txn.profiles?.full_name}?`)) return
    const newBalance = parseFloat(txn.profiles?.wallet_balance || 0) + parseFloat(txn.amount)
    await supabase.from('profiles').update({ wallet_balance: newBalance }).eq('id', txn.user_id)
    await supabase.from('transactions').update({ status: 'success' }).eq('id', txn.id)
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
    const providerIdField = {
      'SMEPlug': 'smeplug_plan_id',
      'AMS DATA': 'amsdata_plan_id',
      'Ridamsub': 'ridamsub_plan_id',
    }[newPlan.selected_provider] || 'smeplug_plan_id'
    if (!newPlan.plan_name || !newPlan.cost_price || !newPlan.selling_price || !newPlan[providerIdField]) {
      toast.error(`Please fill in all fields including the ${newPlan.selected_provider} Plan ID`)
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
      ridamsub_plan_id: newPlan.ridamsub_plan_id || null,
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
        ridamsub_plan_id: '',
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
      ridamsub_plan_id: plan.ridamsub_plan_id || null,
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

  const handleAddProvider = async () => {
    if (!newProvider.name || !newProvider.api_url || !newProvider.api_key) {
      toast.error('Please fill in all fields')
      return
    }
    const { error } = await supabase.from('providers').insert({
      name: newProvider.name,
      api_url: newProvider.api_url,
      api_key: newProvider.api_key,
      request_format: {
        method: 'POST', auth_type: 'apikey',
        body: { network_field: 'network', plan_field: 'plan', phone_field: 'mobile', network_format: 'id' }
      },
      success_check: 'status_success'
    })
    if (error) {
      toast.error('Could not add provider')
    } else {
      toast.success('Provider added!')
      setNewProvider({ name: '', api_url: '', api_key: '' })
      fetchProviders()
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
    const newBalance = parseFloat(txn.profiles?.wallet_balance || 0) + parseFloat(txn.amount)
    await supabase.from('profiles').update({ wallet_balance: newBalance }).eq('id', txn.user_id)
    await supabase.from('transactions').update({ status: 'failed' }).eq('id', txn.id)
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

  const getStatusStyle = (status) => {
    const styles = {
      success: { background: '#e6f5ee', color: '#1a7f4b' },
      pending: { background: '#fff5e0', color: '#b07c00' },
      failed: { background: '#fdecea', color: '#c0392b' },
    }
    return styles[status] || styles.pending
  }

  // ─── Tabs ──────────────────────────────────────────────────────

  const tabs = [
    { id: 'overview', label: '📊 Overview' },
    { id: 'transactions', label: '💳 Transactions' },
    { id: 'funding', label: '🏦 Funding' },
    { id: 'users', label: '👥 Users' },
    { id: 'plans', label: '📡 Data Plans' },
    { id: 'providers', label: '🔌 Providers' },
    { id: 'settings', label: '⚙️ Settings' },
  ]

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0d2246' }}>
        <p style={{ color: '#7aa3cc', fontSize: '14px' }}>Loading Admin Dashboard...</p>
      </div>
    )
  }

  return (
    <div className="app-container">

      {/* Header */}
      <div style={{ background: '#0d2246', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <p style={{ color: '#7aa3cc', fontSize: '11px' }}>Admin Panel</p>
          <h2 style={{ color: '#ffffff', fontSize: '16px', fontWeight: '600' }}>SIF Dashboard</h2>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={() => navigate('/dashboard')} style={{ background: 'rgba(122,163,204,0.2)', border: '1px solid #7aa3cc', color: '#7aa3cc', borderRadius: '6px', padding: '6px 12px', fontSize: '11px', cursor: 'pointer', fontWeight: '600' }}>
            👤 My Account
          </button>
          <button onClick={handleLogout} style={{ background: 'transparent', border: '1px solid #7aa3cc', color: '#7aa3cc', borderRadius: '6px', padding: '6px 12px', fontSize: '11px', cursor: 'pointer' }}>
            Logout
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', background: '#ffffff', borderBottom: '1px solid #e8f0f8', overflowX: 'auto' }}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{ flex: 1, background: 'transparent', border: 'none', borderBottom: activeTab === tab.id ? '3px solid #0d2246' : '3px solid transparent', padding: '12px 8px', fontSize: '11px', fontWeight: '600', color: activeTab === tab.id ? '#0d2246' : '#5a7fa8', cursor: 'pointer', whiteSpace: 'nowrap' }}>
            {tab.label}
          </button>
        ))}
      </div>

      <div style={{ padding: '16px' }}>

        {/* ── OVERVIEW ── */}
        {activeTab === 'overview' && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '20px' }}>
              {[
                { label: 'Total Users', value: stats.totalUsers, icon: '👥' },
                { label: 'Total Transactions', value: stats.totalTransactions, icon: '💳' },
                { label: 'Total Wallet Balance', value: `₦${stats.totalWalletBalance.toLocaleString()}`, icon: '💰' },
                { label: "Today's Profit", value: `₦${Math.max(0, stats.todayProfit).toLocaleString()}`, icon: '📈' },
                { label: "Today's Sales", value: `₦${stats.todaySales.toLocaleString()}`, icon: '🛒' },
                { label: "Today's Txns", value: stats.todayTransactions, icon: '📋' },
              ].map((stat) => (
                <div key={stat.label} style={{ background: '#ffffff', border: '1px solid #e8f0f8', borderRadius: '12px', padding: '14px', textAlign: 'center' }}>
                  <p style={{ fontSize: '20px', marginBottom: '4px' }}>{stat.icon}</p>
                  <p style={{ fontSize: '18px', fontWeight: '700', color: '#0d2246', marginBottom: '4px' }}>{stat.value}</p>
                  <p style={{ fontSize: '10px', color: '#5a7fa8', fontWeight: '500' }}>{stat.label}</p>
                </div>
              ))}
            </div>
            <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#0d2246', marginBottom: '12px' }}>Recent Transactions</h3>
            {transactions.slice(0, 5).map((txn) => (
              <div key={txn.id} onClick={() => setSelectedTxn(txn)} style={{ cursor: 'pointer', background: '#ffffff', border: '1px solid #e8f0f8', borderRadius: '10px', padding: '12px', marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <p style={{ fontSize: '12px', fontWeight: '600', color: '#0d2246' }}>{txn.profiles?.full_name || 'User'}</p>
                  <p style={{ fontSize: '11px', color: '#5a7fa8' }}>{txn.description}</p>
                  <p style={{ fontSize: '10px', color: '#5a7fa8' }}>{formatDate(txn.created_at)}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ fontSize: '14px', fontWeight: '700', color: '#0d2246' }}>₦{parseFloat(txn.amount).toLocaleString()}</p>
                  <span style={{ fontSize: '10px', padding: '2px 8px', borderRadius: '20px', fontWeight: '600', ...getStatusStyle(txn.status) }}>{txn.status}</span>
                </div>
              </div>
            ))}
          </>
        )}

        {/* ── TRANSACTIONS ── */}
        {activeTab === 'transactions' && (
          <>
            <p style={{ fontSize: '12px', color: '#5a7fa8', marginBottom: '12px' }}>{transactions.length} total transactions</p>
            {transactions.map((txn) => (
              <div key={txn.id} onClick={() => setSelectedTxn(txn)} style={{ cursor: 'pointer', background: '#ffffff', border: '1px solid #e8f0f8', borderRadius: '10px', padding: '12px', marginBottom: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <p style={{ fontSize: '13px', fontWeight: '600', color: '#0d2246' }}>{txn.profiles?.full_name || 'User'}</p>
                  <p style={{ fontSize: '14px', fontWeight: '700', color: '#0d2246' }}>₦{parseFloat(txn.amount).toLocaleString()}</p>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <p style={{ fontSize: '11px', color: '#5a7fa8' }}>{txn.description}</p>
                    <p style={{ fontSize: '10px', color: '#5a7fa8' }}>{formatDate(txn.created_at)}</p>
                  </div>
                  <span style={{ fontSize: '10px', padding: '2px 8px', borderRadius: '20px', fontWeight: '600', ...getStatusStyle(txn.status) }}>{txn.status}</span>
                </div>
              </div>
            ))}
          </>
        )}

        {/* ── FUNDING ── */}
        {activeTab === 'funding' && (
          <>
            <p style={{ fontSize: '12px', color: '#5a7fa8', marginBottom: '12px' }}>
              {pendingFunding.length} pending funding request{pendingFunding.length !== 1 ? 's' : ''}
            </p>
            {pendingFunding.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px', background: '#f0f5fb', borderRadius: '12px' }}>
                <p style={{ fontSize: '24px', marginBottom: '8px' }}>✅</p>
                <p style={{ fontSize: '14px', color: '#5a7fa8' }}>No pending funding requests</p>
              </div>
            ) : (
              pendingFunding.map((txn) => (
                <div key={txn.id} style={{ background: '#ffffff', border: '1px solid #e8f0f8', borderRadius: '12px', padding: '14px', marginBottom: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <div>
                      <p style={{ fontSize: '13px', fontWeight: '700', color: '#0d2246' }}>{txn.profiles?.full_name}</p>
                      <p style={{ fontSize: '11px', color: '#5a7fa8' }}>{txn.profiles?.phone}</p>
                      <p style={{ fontSize: '11px', color: '#5a7fa8' }}>{formatDate(txn.created_at)}</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ fontSize: '20px', fontWeight: '700', color: '#0d2246' }}>₦{parseFloat(txn.amount).toLocaleString()}</p>
                      <p style={{ fontSize: '11px', color: '#5a7fa8' }}>Bal: ₦{parseFloat(txn.profiles?.wallet_balance || 0).toLocaleString()}</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={() => handleCreditWallet(txn)} style={{ flex: 1, background: '#e6f5ee', color: '#1a7f4b', border: 'none', borderRadius: '8px', padding: '10px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}>
                      ✅ Credit Wallet
                    </button>
                    <button onClick={() => handleRejectFunding(txn.id)} style={{ flex: 1, background: '#fdecea', color: '#c0392b', border: 'none', borderRadius: '8px', padding: '10px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}>
                      ❌ Reject
                    </button>
                  </div>
                </div>
              ))
            )}
          </>
        )}

        {/* ── USERS ── */}
        {activeTab === 'users' && (
          <>
            <input
              type="text"
              placeholder="🔍 Search by name, email or phone..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #c5d5e8', fontSize: '13px', color: '#0d2246', background: '#f0f5fb', outline: 'none', boxSizing: 'border-box', marginBottom: '10px' }}
            />
            <p style={{ fontSize: '12px', color: '#5a7fa8', marginBottom: '12px' }}>
              {filteredUsers.length} of {users.length} users
            </p>
            {filteredUsers.map((u) => (
              <div key={u.id} style={{ background: '#ffffff', border: '1px solid #e8f0f8', borderRadius: '10px', padding: '12px', marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '36px', height: '36px', background: '#0d2246', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff', fontSize: '14px', fontWeight: '700', flexShrink: 0 }}>
                    {u.full_name?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p style={{ fontSize: '13px', fontWeight: '600', color: '#0d2246' }}>{u.full_name}</p>
                    <p style={{ fontSize: '11px', color: '#5a7fa8' }}>{u.phone}</p>
                    <p style={{ fontSize: '10px', color: '#5a7fa8' }}>{u.email}</p>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ fontSize: '13px', fontWeight: '700', color: '#0d2246' }}>₦{parseFloat(u.wallet_balance || 0).toLocaleString()}</p>
                  <p style={{ fontSize: '10px', color: '#5a7fa8' }}>Balance</p>
                </div>
              </div>
            ))}
          </>
        )}

        {/* ── DATA PLANS ── */}
        {activeTab === 'plans' && (
          <>
            <div style={{ background: '#f0f5fb', borderRadius: '12px', padding: '16px', marginBottom: '20px', border: '1px solid #c5d5e8' }}>
              <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#0d2246', marginBottom: '12px' }}>➕ Add New Plan</h3>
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
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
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
                <label>AMSData Plan ID (optional)</label>
                <input
                  type="text"
                  placeholder="e.g. 1"
                  value={newPlan.amsdata_plan_id}
                  onChange={(e) =>
                    setNewPlan({ ...newPlan, amsdata_plan_id: e.target.value })
                  }
                />
              </div>
              
              <div className="input-group">
                <label>API Provider for This Plan</label>
                <select
                  value={newPlan.selected_provider}
                  onChange={(e) =>
                    setNewPlan({ ...newPlan, selected_provider: e.target.value })
                  }
                >
                  <option value="SMEPlug">SMEPlug</option>
                  <option value="AMS DATA">AMS DATA</option>
                  <option value="Ridamsub">Ridamsub</option>
                </select>
              </div>


              <div className="input-group">
                <label>SMEPlug Plan ID</label>
                <input type="text" placeholder="e.g. 173" value={newPlan.smeplug_plan_id} onChange={(e) => setNewPlan({ ...newPlan, smeplug_plan_id: e.target.value })} />
              </div>

              <div className="input-group">
                <label>Ridamsub Plan ID</label>
                <input type="text" placeholder="Plan ID from your Ridamsub dashboard" value={newPlan.ridamsub_plan_id} onChange={(e) => setNewPlan({ ...newPlan, ridamsub_plan_id: e.target.value })} />
              </div>
              
              

              <button className="btn-primary" onClick={handleAddPlan}>Add Plan</button>
            </div>

            <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#0d2246', marginBottom: '12px' }}>Existing Plans ({plans.length})</h3>
            {plans.map((plan) => (
              <div key={plan.id} style={{ background: '#ffffff', border: '1px solid #e8f0f8', borderRadius: '10px', padding: '12px', marginBottom: '8px' }}>
                {editingPlan?.id !== plan.id ? (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <p style={{ fontSize: '13px', fontWeight: '600', color: '#0d2246' }}>{plan.network} — {plan.plan_name} {plan.plan_type ? `(${plan.plan_type})` : ''}</p>
                      <p style={{ fontSize: '11px', color: '#5a7fa8' }}>Cost: ₦{plan.cost_price} → Sell: ₦{plan.selling_price}</p>
                      <p style={{ fontSize: '11px', color: '#5a7fa8' }}>{plan.validity} • ID: {plan.smeplug_plan_id}</p>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-end' }}>
                      <button onClick={() => handleTogglePlan(plan.id, plan.is_active)} style={{ background: plan.is_active ? '#e6f5ee' : '#fdecea', color: plan.is_active ? '#1a7f4b' : '#c0392b', border: 'none', borderRadius: '6px', padding: '4px 10px', fontSize: '11px', fontWeight: '600', cursor: 'pointer' }}>
                        {plan.is_active ? 'Active' : 'Inactive'}
                      </button>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button onClick={() => setEditingPlan(plan)} style={{ background: '#f0f5fb', color: '#0d2246', border: '1px solid #c5d5e8', borderRadius: '6px', padding: '4px 10px', fontSize: '11px', fontWeight: '600', cursor: 'pointer' }}>✏️ Edit</button>
                        <button onClick={() => handleDeletePlan(plan.id)} style={{ background: '#fdecea', color: '#c0392b', border: 'none', borderRadius: '6px', padding: '4px 10px', fontSize: '11px', fontWeight: '600', cursor: 'pointer' }}>🗑️</button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <p style={{ fontSize: '13px', fontWeight: '600', color: '#0d2246', marginBottom: '10px' }}>Editing: {plan.network} — {plan.plan_name}</p>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <div className="input-group"><label>Plan Name</label><input type="text" value={editingPlan.plan_name} onChange={(e) => setEditingPlan({ ...editingPlan, plan_name: e.target.value })} /></div>
                      <div className="input-group"><label>Validity</label><input type="text" value={editingPlan.validity} onChange={(e) => setEditingPlan({ ...editingPlan, validity: e.target.value })} /></div>
                      <div className="input-group"><label>Cost Price (₦)</label><input type="number" value={editingPlan.cost_price} onChange={(e) => setEditingPlan({ ...editingPlan, cost_price: e.target.value })} /></div>
                      <div className="input-group"><label>Selling Price (₦)</label><input type="number" value={editingPlan.selling_price} onChange={(e) => setEditingPlan({ ...editingPlan, selling_price: e.target.value })} /></div>
                    </div>

                    <div className="input-group">
                      <label>SMEPlug Plan ID</label>
                      <input
                        type="text"
                        value={editingPlan.smeplug_plan_id || ''}
                        onChange={(e) =>
                          setEditingPlan({ ...editingPlan, smeplug_plan_id: e.target.value })
                        }
                      />
                    </div>
                    
                    <div className="input-group">
                      <label>AMSData Plan ID</label>
                      <input
                        type="text"
                        placeholder="Enter the plan ID from AMSData"
                        value={editingPlan.amsdata_plan_id || ''}
                        onChange={(e) =>
                          setEditingPlan({
                            ...editingPlan,
                            amsdata_plan_id: e.target.value
                          })
                        }
                      />
                    </div>

                    <div className="input-group">
                      <label>Ridamsub Plan ID</label>
                      <input
                        type="text"
                        placeholder="Plan ID from your Ridamsub dashboard"
                        value={editingPlan.ridamsub_plan_id || ''}
                        onChange={(e) =>
                          setEditingPlan({ ...editingPlan, ridamsub_plan_id: e.target.value })
                        }
                      />
                    </div>

                    <div className="input-group">
                      <label>API Provider for This Plan</label>
                      <select
                        value={editingPlan.selected_provider || 'SMEPlug'}
                        onChange={(e) =>
                          setEditingPlan({ ...editingPlan, selected_provider: e.target.value })
                        }
                      >
                        <option value="SMEPlug">SMEPlug</option>
                        <option value="AMS DATA">AMS DATA</option>
                        <option value="Ridamsub">Ridamsub</option>
                      </select>
                    </div>


                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn-primary" onClick={() => handleUpdatePlan(editingPlan)} style={{ flex: 1 }}>💾 Save Changes</button>
                      <button onClick={() => setEditingPlan(null)} style={{ flex: 1, background: '#f0f5fb', color: '#0d2246', border: '1px solid #c5d5e8', borderRadius: '10px', padding: '14px', fontSize: '14px', fontWeight: '500', cursor: 'pointer' }}>Cancel</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </>
        )}

        {/* ── PROVIDERS ── */}
        {activeTab === 'providers' && (
          <>
            <div style={{ background: '#f0f5fb', borderRadius: '12px', padding: '16px', marginBottom: '20px', border: '1px solid #c5d5e8' }}>
              <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#0d2246', marginBottom: '12px' }}>➕ Add New Provider</h3>
              <div className="input-group"><label>Provider Name</label><input type="text" placeholder="e.g. AMS Data" value={newProvider.name} onChange={(e) => setNewProvider({ ...newProvider, name: e.target.value })} /></div>
              <div className="input-group"><label>API URL</label><input type="text" placeholder="https://provider.com/api/data/" value={newProvider.api_url} onChange={(e) => setNewProvider({ ...newProvider, api_url: e.target.value })} /></div>
              <div className="input-group"><label>API Key</label><input type="text" placeholder="Your API key" value={newProvider.api_key} onChange={(e) => setNewProvider({ ...newProvider, api_key: e.target.value })} /></div>
              <button className="btn-primary" onClick={handleAddProvider}>Add Provider</button>
            </div>

            <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#0d2246', marginBottom: '12px' }}>🔀 Provider Routing</h3>
            <p style={{ fontSize: '12px', color: '#5a7fa8', marginBottom: '12px' }}>Set which provider handles each network and data type</p>
            {routes.map((route) => (
              <div key={route.id} style={{ background: '#ffffff', border: '1px solid #e8f0f8', borderRadius: '10px', padding: '12px', marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <p style={{ fontSize: '13px', fontWeight: '600', color: '#0d2246' }}>{route.network} — {route.plan_type}</p>
                  <p style={{ fontSize: '11px', color: '#5a7fa8' }}>Current: {route.providers?.name}</p>
                </div>
                <select value={route.provider_id} onChange={(e) => handleUpdateRoute(route.id, e.target.value)} style={{ border: '1px solid #c5d5e8', borderRadius: '6px', padding: '6px 10px', fontSize: '12px', color: '#0d2246', background: '#f0f5fb' }}>
                  {providers.map((p) => (<option key={p.id} value={p.id}>{p.name}</option>))}
                </select>
              </div>
            ))}

            <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#0d2246', marginBottom: '12px', marginTop: '20px' }}>📋 All Providers</h3>
            {providers.map((provider) => (
              <div key={provider.id} style={{ background: '#ffffff', border: '1px solid #e8f0f8', borderRadius: '10px', padding: '12px', marginBottom: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <p style={{ fontSize: '13px', fontWeight: '600', color: '#0d2246' }}>{provider.name}</p>
                    <p style={{ fontSize: '11px', color: '#5a7fa8' }}>{provider.api_url}</p>
                  </div>
                  <span style={{ background: provider.is_active ? '#e6f5ee' : '#fdecea', color: provider.is_active ? '#1a7f4b' : '#c0392b', fontSize: '11px', padding: '4px 10px', borderRadius: '20px', fontWeight: '600' }}>
                    {provider.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
            ))}
          </>
        )}

        {/* ── SETTINGS ── */}
        {activeTab === 'settings' && (
          <>
            {/* Data Delivery Mode */}
            <div style={{ background: '#f0f5fb', borderRadius: '12px', padding: '16px', marginBottom: '16px', border: '1px solid #c5d5e8' }}>
              <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#0d2246', marginBottom: '8px' }}>📡 Data Delivery Mode</h3>
              <p style={{ fontSize: '12px', color: '#5a7fa8', marginBottom: '16px' }}>
                Switch between automatic (SMEPlug API) and manual (you share data yourself) delivery.
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
                <button
                  onClick={() => handleUpdateDeliveryMode('automatic')}
                  style={{ background: deliveryMode === 'automatic' ? '#0d2246' : '#ffffff', color: deliveryMode === 'automatic' ? '#ffffff' : '#0d2246', border: '2px solid #0d2246', borderRadius: '10px', padding: '14px', fontSize: '13px', fontWeight: '700', cursor: 'pointer' }}>
                  ⚡ Automatic
                  <p style={{ fontSize: '10px', fontWeight: '400', marginTop: '4px', opacity: 0.8 }}>SMEPlug handles delivery</p>
                </button>
                <button
                  onClick={() => handleUpdateDeliveryMode('manual')}
                  style={{ background: deliveryMode === 'manual' ? '#c0392b' : '#ffffff', color: deliveryMode === 'manual' ? '#ffffff' : '#c0392b', border: '2px solid #c0392b', borderRadius: '10px', padding: '14px', fontSize: '13px', fontWeight: '700', cursor: 'pointer' }}>
                  👋 Manual
                  <p style={{ fontSize: '10px', fontWeight: '400', marginTop: '4px', opacity: 0.8 }}>You share data manually</p>
                </button>
              </div>
              <div style={{ background: deliveryMode === 'manual' ? '#fdecea' : '#e6f5ee', borderRadius: '8px', padding: '10px' }}>
                <p style={{ fontSize: '12px', color: deliveryMode === 'manual' ? '#c0392b' : '#1a7f4b', fontWeight: '600' }}>
                  {deliveryMode === 'manual'
                    ? '⚠️ Manual mode — you must share data manually for every order'
                    : '✅ Automatic mode — SMEPlug handles all deliveries'}
                </p>
              </div>
            </div>

            {/* Pending Data Orders — shows only in manual mode */}
            {deliveryMode === 'manual' && (
              <div style={{ background: '#f0f5fb', borderRadius: '12px', padding: '16px', marginBottom: '16px', border: '1px solid #c5d5e8' }}>
                <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#0d2246', marginBottom: '12px' }}>
                  📋 Pending Data Orders ({pendingDataOrders.length})
                </h3>
                {pendingDataOrders.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '20px', background: '#ffffff', borderRadius: '10px' }}>
                    <p style={{ fontSize: '13px', color: '#5a7fa8' }}>✅ No pending data orders</p>
                  </div>
                ) : (
                  pendingDataOrders.map((txn) => (
                    <div key={txn.id} style={{ background: '#ffffff', borderRadius: '10px', padding: '14px', marginBottom: '10px', border: '1px solid #e8f0f8' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <div>
                          <p style={{ fontSize: '13px', fontWeight: '700', color: '#0d2246' }}>{txn.profiles?.full_name}</p>
                          <p style={{ fontSize: '11px', color: '#5a7fa8' }}>{txn.profiles?.phone}</p>
                          <p style={{ fontSize: '11px', color: '#5a7fa8' }}>{txn.description}</p>
                          <p style={{ fontSize: '10px', color: '#5a7fa8' }}>{formatDate(txn.created_at)}</p>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <p style={{ fontSize: '18px', fontWeight: '700', color: '#0d2246' }}>₦{parseFloat(txn.amount).toLocaleString()}</p>
                          <span style={{ fontSize: '10px', background: '#fff5e0', color: '#b07c00', padding: '2px 8px', borderRadius: '20px', fontWeight: '600' }}>pending</span>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button onClick={() => handleMarkDataSuccess(txn)} style={{ flex: 1, background: '#e6f5ee', color: '#1a7f4b', border: 'none', borderRadius: '8px', padding: '10px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}>
                          ✅ Mark Successful
                        </button>
                        <button onClick={() => handleRefundAndFail(txn)} style={{ flex: 1, background: '#fdecea', color: '#c0392b', border: 'none', borderRadius: '8px', padding: '10px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}>
                          ↩️ Refund & Fail
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Airtime Margin */}
            <div style={{ background: '#f0f5fb', borderRadius: '12px', padding: '16px', marginBottom: '16px', border: '1px solid #c5d5e8' }}>
              <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#0d2246', marginBottom: '8px' }}>📶 Airtime Profit Margin</h3>
              <p style={{ fontSize: '12px', color: '#5a7fa8', marginBottom: '12px' }}>
                Set the % profit margin earned on every airtime sale. Used to calculate Today's Profit.
              </p>
              <div className="input-group">
                <label>Margin Percentage (%)</label>
                <input type="number" step="0.1" placeholder="e.g. 2" value={airtimeMargin} onChange={(e) => setAirtimeMargin(e.target.value)} />
              </div>
              <p style={{ fontSize: '11px', color: '#5a7fa8', marginBottom: '12px' }}>
                Example: 2% margin on ₦1,000 airtime = ₦20 profit
              </p>
              <button className="btn-primary" onClick={handleUpdateAirtimeMargin}>Save Margin</button>
            </div>

            {/* Referral Bonus */}
            <div style={{ background: '#f0f5fb', borderRadius: '12px', padding: '16px', border: '1px solid #c5d5e8' }}>
              <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#0d2246', marginBottom: '8px' }}>🎁 Referral Bonus Amount</h3>
              <p style={{ fontSize: '12px', color: '#5a7fa8', marginBottom: '12px' }}>
                Amount a user earns when their referred friend makes their first purchase.
              </p>
              <div className="input-group">
                <label>Bonus Amount (₦)</label>
                <input type="number" placeholder="e.g. 50" value={referralBonus} onChange={(e) => setReferralBonus(e.target.value)} />
              </div>
              <button className="btn-primary" onClick={handleUpdateReferralBonus}>Save Bonus Amount</button>
            </div>
          </>
        )}

      </div>

      <div style={{ height: '20px' }} />

      {/* ── TRANSACTION DETAILS (opens when a transaction is tapped) ── */}
      {selectedTxn && (() => {
        const t = selectedTxn
        const isFunding = t.type === 'wallet_funding'
        const hasCost = !isFunding && t.cost_price !== null && t.cost_price !== undefined && parseFloat(t.cost_price) > 0
        const profit = hasCost ? parseFloat(t.amount) - parseFloat(t.cost_price) : null
        const rows = [
          { label: 'Customer', value: t.profiles?.full_name || 'User' },
          t.profiles?.phone && { label: 'Customer Phone', value: t.profiles.phone },
          t.profiles?.email && { label: 'Customer Email', value: t.profiles.email },
          t.profiles?.wallet_balance !== undefined && { label: 'Wallet Balance Now', value: `₦${parseFloat(t.profiles.wallet_balance || 0).toLocaleString()}` },
          { label: 'Type', value: t.type },
          t.network && { label: 'Network', value: t.network },
          t.phone_number && { label: 'Sent To', value: t.phone_number },
          { label: 'Description', value: t.description },
          hasCost && { label: 'Cost Price', value: `₦${parseFloat(t.cost_price).toLocaleString()}` },
          hasCost && { label: 'Profit', value: `₦${profit.toLocaleString()}` },
          { label: 'Date & Time', value: new Date(t.created_at).toLocaleString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) },
          { label: 'Reference', value: t.reference },
          { label: 'Transaction ID', value: t.id },
        ].filter(Boolean)
        const closeAndRefresh = () => { setSelectedTxn(null); fetchTransactions() }

        return (
          <div onClick={() => setSelectedTxn(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(13,34,70,0.55)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', zIndex: 1000 }}>
            <div onClick={(e) => e.stopPropagation()} style={{ background: '#ffffff', width: '100%', maxWidth: '480px', maxHeight: '88vh', overflowY: 'auto', borderRadius: '16px 16px 0 0', padding: '20px 16px 24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: '700', color: '#0d2246' }}>Transaction Details</h3>
                <button onClick={() => setSelectedTxn(null)} style={{ background: 'transparent', border: 'none', fontSize: '20px', color: '#5a7fa8', cursor: 'pointer' }}>✕</button>
              </div>

              <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                <p style={{ fontSize: '26px', fontWeight: '700', color: '#0d2246' }}>{isFunding ? '+' : '-'}₦{parseFloat(t.amount).toLocaleString()}</p>
                <span style={{ display: 'inline-block', marginTop: '6px', fontSize: '11px', padding: '3px 12px', borderRadius: '20px', fontWeight: '600', ...getStatusStyle(t.status) }}>{t.status}</span>
              </div>

              <div style={{ background: '#f0f5fb', borderRadius: '12px', padding: '4px 14px', border: '1px solid #c5d5e8', marginBottom: '14px' }}>
                {rows.map((row, i) => (
                  <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', gap: '14px', padding: '10px 0', borderBottom: i < rows.length - 1 ? '1px solid #dfe9f5' : 'none' }}>
                    <span style={{ fontSize: '11px', color: '#5a7fa8', flexShrink: 0 }}>{row.label}</span>
                    <span style={{ fontSize: '11px', fontWeight: '600', color: '#0d2246', textAlign: 'right', wordBreak: 'break-all' }}>{row.value}</span>
                  </div>
                ))}
              </div>

              {/* Admin actions for pending data orders */}
              {t.type === 'data' && t.status === 'pending' && (
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button onClick={async () => { await handleMarkDataSuccess(t); closeAndRefresh() }} style={{ flex: 1, background: '#e6f5ee', color: '#1a7f4b', border: 'none', borderRadius: '8px', padding: '12px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}>
                    ✅ Mark Delivered
                  </button>
                  <button onClick={async () => { await handleRefundAndFail(t); closeAndRefresh() }} style={{ flex: 1, background: '#fdecea', color: '#c0392b', border: 'none', borderRadius: '8px', padding: '12px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}>
                    ↩️ Refund & Fail
                  </button>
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