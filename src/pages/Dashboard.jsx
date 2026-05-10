import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../services/supabase'

const Dashboard = () => {
  const { user, profile, logout, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) {
      navigate('/login')
      return
    }
    refreshProfile()
    fetchRecentTransactions()
  }, [user])

  useEffect(() => {
    if (profile?.is_admin) {
      navigate('/admin')
    }
  }, [profile])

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

  const quickActions = [
    { icon: '📶', label: 'Buy Airtime', path: '/buy-airtime' },
    { icon: '📡', label: 'Buy Data', path: '/buy-data' },
    { icon: '💳', label: 'Fund Wallet', path: '/fund-wallet' },
    { icon: '📋', label: 'History', path: '/transactions' },
  ]

  const getStatusBadge = (status) => {
    const styles = {
      success: { background: '#e6f5ee', color: '#1a7f4b' },
      pending: { background: '#fff5e0', color: '#b07c00' },
      failed: { background: '#fdecea', color: '#c0392b' },
    }
    return styles[status] || styles.pending
  }

  return (
    <div className="app-container">
      <div style={{ background: '#0d2246', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <p style={{ color: '#7aa3cc', fontSize: '12px' }}>Welcome back,</p>
          <h2 style={{ color: '#ffffff', fontSize: '16px', fontWeight: '600' }}>
            {profile?.full_name?.split(' ')[0] || 'User'} 👋
          </h2>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '20px', fontWeight: '700', color: '#ffffff', letterSpacing: '2px' }}>SIF</span>
          <button onClick={handleLogout} style={{ background: 'transparent', border: '1px solid #7aa3cc', color: '#7aa3cc', borderRadius: '6px', padding: '4px 10px', fontSize: '11px', cursor: 'pointer' }}>
            Logout
          </button>
        </div>
      </div>

      <div style={{ padding: '16px' }}>

        <div style={{ background: 'linear-gradient(135deg, #0d2246 0%, #1e3a5f 100%)', borderRadius: '16px', padding: '20px', marginBottom: '20px', boxShadow: '0 4px 20px rgba(13,34,70,0.2)' }}>
          <p style={{ color: '#7aa3cc', fontSize: '12px', marginBottom: '6px' }}>Wallet Balance</p>
          <h1 style={{ color: '#ffffff', fontSize: '32px', fontWeight: '700', marginBottom: '4px' }}>
            ₦{parseFloat(profile?.wallet_balance || 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
          </h1>
          <p style={{ color: '#7aa3cc', fontSize: '11px' }}>{profile?.phone || ''}</p>
          <button onClick={() => navigate('/fund-wallet')} style={{ marginTop: '14px', background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.3)', color: '#ffffff', borderRadius: '8px', padding: '8px 16px', fontSize: '12px', cursor: 'pointer', fontWeight: '500' }}>
            + Fund Wallet
          </button>
        </div>

        <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#0d2246', marginBottom: '12px' }}>Quick Actions</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '20px' }}>
          {quickActions.map((action) => (
            <button key={action.label} onClick={() => navigate(action.path)} style={{ background: '#f0f5fb', border: '1px solid #c5d5e8', borderRadius: '12px', padding: '16px 12px', textAlign: 'center', cursor: 'pointer' }}>
              <div style={{ fontSize: '24px', marginBottom: '6px' }}>{action.icon}</div>
              <div style={{ fontSize: '12px', fontWeight: '600', color: '#0d2246' }}>{action.label}</div>
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#0d2246' }}>Recent Transactions</h3>
          <button onClick={() => navigate('/transactions')} style={{ background: 'transparent', border: 'none', color: '#5a7fa8', fontSize: '12px', cursor: 'pointer' }}>
            See all →
          </button>
        </div>

        {loading ? (
          <p style={{ textAlign: 'center', color: '#5a7fa8', fontSize: '13px' }}>Loading...</p>
        ) : transactions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '30px', background: '#f0f5fb', borderRadius: '12px' }}>
            <p style={{ fontSize: '24px', marginBottom: '8px' }}>📭</p>
            <p style={{ color: '#5a7fa8', fontSize: '13px' }}>No transactions yet</p>
            <p style={{ color: '#5a7fa8', fontSize: '12px', marginTop: '4px' }}>Buy airtime or data to get started!</p>
          </div>
        ) : (
          transactions.map((txn) => (
            <div key={txn.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid #e8f0f8' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '36px', height: '36px', background: '#f0f5fb', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px' }}>
                  {txn.type === 'airtime' ? '📶' : txn.type === 'data' ? '📡' : '💳'}
                </div>
                <div>
                  <p style={{ fontSize: '13px', fontWeight: '500', color: '#0d2246' }}>{txn.description}</p>
                  <p style={{ fontSize: '11px', color: '#5a7fa8' }}>
                    {new Date(txn.created_at).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ fontSize: '13px', fontWeight: '600', color: txn.type === 'wallet_funding' ? '#1a7f4b' : '#c0392b' }}>
                  {txn.type === 'wallet_funding' ? '+' : '-'}₦{parseFloat(txn.amount).toLocaleString()}
                </p>
                <span style={{ fontSize: '10px', padding: '2px 8px', borderRadius: '20px', fontWeight: '500', ...getStatusBadge(txn.status) }}>
                  {txn.status}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      <div style={{ position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)', width: '100%', maxWidth: '420px', background: '#ffffff', borderTop: '1px solid #e8f0f8', display: 'flex', justifyContent: 'space-around', padding: '10px 0', zIndex: 100 }}>
        {[
          { icon: '🏠', label: 'Home', path: '/dashboard' },
          { icon: '📶', label: 'Airtime', path: '/buy-airtime' },
          { icon: '📡', label: 'Data', path: '/buy-data' },
          { icon: '👤', label: 'Profile', path: '/profile' },
        ].map((item) => (
          <button key={item.label} onClick={() => navigate(item.path)} style={{ background: 'transparent', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', cursor: 'pointer', padding: '4px 12px' }}>
            <span style={{ fontSize: '18px' }}>{item.icon}</span>
            <span style={{ fontSize: '10px', color: '#5a7fa8', fontWeight: '500' }}>{item.label}</span>
          </button>
        ))}
      </div>

      <div style={{ height: '70px' }} />
    </div>
  )
}

export default Dashboard