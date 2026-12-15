import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../services/supabase'
import toast from 'react-hot-toast'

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

  const autoCreateVirtualAccount = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()

      const response = await fetch('https://yxevjqjbiyrvteimrbrz.supabase.co/functions/v1/sif-api', {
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

      {/* Header */}
      <div style={{ background: '#0d2246', padding: '20px 20px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <p style={{ color: '#7aa3cc', fontSize: '12px' }}>Welcome back,</p>
          <h2 style={{ color: '#ffffff', fontSize: '16px', fontWeight: '700' }}>
            {profile?.full_name?.split(' ')[0] || 'User'} 👋
          </h2>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '22px', fontWeight: '800', color: '#ffffff', letterSpacing: '3px' }}>SIF</span>
          <button onClick={handleLogout} style={{ background: 'transparent', border: '1px solid #7aa3cc', color: '#7aa3cc', borderRadius: '6px', padding: '4px 10px', fontSize: '11px', cursor: 'pointer' }}>
            Logout
          </button>
        </div>
      </div>

      <div style={{ padding: '16px' }}>

        {/* Wallet Card */}
        <div style={{ background: 'linear-gradient(135deg, #0d2246 0%, #1e3a5f 100%)', borderRadius: '20px', padding: '20px', marginBottom: '16px', boxShadow: '0 8px 24px rgba(13,34,70,0.25)' }}>
          <p style={{ color: '#7aa3cc', fontSize: '11px', marginBottom: '6px' }}>Wallet Balance</p>
          <h1 style={{ color: '#ffffff', fontSize: '32px', fontWeight: '800', marginBottom: '16px' }}>
            ₦{parseFloat(profile?.wallet_balance || 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
          </h1>

          {/* Virtual Account Box */}
          {profile?.virtual_account_number ? (
            <div style={{ background: 'rgba(255,255,255,0.08)', borderRadius: '12px', padding: '12px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div>
                <p style={{ color: '#7aa3cc', fontSize: '9px', fontWeight: '600', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '4px' }}>
                  Your PalmPay Account
                </p>
                <p style={{ color: '#ffffff', fontSize: '16px', fontWeight: '700', letterSpacing: '1px', marginBottom: '2px' }}>
                  {profile.virtual_account_number}
                </p>
                <p style={{ color: '#7aa3cc', fontSize: '10px' }}>
                  {profile.virtual_account_name} • {profile.virtual_account_bank}
                </p>
              </div>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(profile.virtual_account_number)
                  toast.success('Account number copied!')
                }}
                style={{ background: 'rgba(122,163,204,0.2)', border: '1px solid rgba(122,163,204,0.3)', color: '#7aa3cc', fontSize: '10px', padding: '8px 12px', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', flexShrink: 0 }}>
                📋 Copy
              </button>
            </div>
          ) : (
            <div
              onClick={() => navigate('/fund-wallet')}
              style={{ background: 'rgba(255,255,255,0.06)', borderRadius: '12px', padding: '12px 14px', marginBottom: '12px', cursor: 'pointer', border: '1px dashed rgba(122,163,204,0.3)' }}>
              <p style={{ color: '#7aa3cc', fontSize: '12px', textAlign: 'center' }}>
                🏦 Tap to setup your virtual account
              </p>
            </div>
          )}

          <button
            onClick={() => navigate('/fund-wallet')}
            style={{ width: '100%', background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.2)', color: '#ffffff', borderRadius: '10px', padding: '10px', fontSize: '12px', cursor: 'pointer', fontWeight: '600', fontFamily: 'inherit' }}>
            + Fund Wallet
          </button>
        </div>

        {/* Quick Actions */}
        <h3 style={{ fontSize: '13px', fontWeight: '700', color: '#0d2246', marginBottom: '10px' }}>Quick Actions</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '20px' }}>
          {[
            { icon: '📶', label: 'Buy Airtime', path: '/buy-airtime' },
            { icon: '📡', label: 'Buy Data', path: '/buy-data' },
            { icon: '💳', label: 'Fund Wallet', path: '/fund-wallet' },
            { icon: '📋', label: 'History', path: '/transactions' },
          ].map((action) => (
            <button
              key={action.label}
              onClick={() => navigate(action.path)}
              style={{ background: '#ffffff', border: '1px solid #e8f0f8', borderRadius: '14px', padding: '16px 12px', textAlign: 'center', cursor: 'pointer', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
              <div style={{ fontSize: '24px', marginBottom: '6px' }}>{action.icon}</div>
              <div style={{ fontSize: '11px', fontWeight: '700', color: '#0d2246' }}>{action.label}</div>
            </button>
          ))}
        </div>

        {/* Recent Transactions */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h3 style={{ fontSize: '13px', fontWeight: '700', color: '#0d2246' }}>Recent Transactions</h3>
          <button onClick={() => navigate('/transactions')} style={{ background: 'transparent', border: 'none', color: '#7aa3cc', fontSize: '12px', cursor: 'pointer' }}>
            See all →
          </button>
        </div>

        {loading ? (
          <p style={{ textAlign: 'center', color: '#5a7fa8', fontSize: '13px' }}>Loading...</p>
        ) : transactions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '30px', background: '#f0f5fb', borderRadius: '14px' }}>
            <p style={{ fontSize: '28px', marginBottom: '8px' }}>📭</p>
            <p style={{ color: '#5a7fa8', fontSize: '13px', fontWeight: '600' }}>No transactions yet</p>
            <p style={{ color: '#5a7fa8', fontSize: '12px', marginTop: '4px' }}>Buy airtime or data to get started!</p>
          </div>
        ) : (
          transactions.map((txn) => (
            <div key={txn.id} onClick={() => navigate(`/transactions/${txn.id}`)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid #f0f5fb', cursor: 'pointer' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '38px', height: '38px', background: '#f0f5fb', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px' }}>
                  {txn.type === 'airtime' ? '📶' : txn.type === 'data' ? '📡' : '💳'}
                </div>
                <div>
                  <p style={{ fontSize: '13px', fontWeight: '600', color: '#0d2246' }}>{txn.description}</p>
                  <p style={{ fontSize: '11px', color: '#5a7fa8' }}>
                    {new Date(txn.created_at).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ fontSize: '13px', fontWeight: '700', color: txn.type === 'wallet_funding' ? '#1a7f4b' : '#c0392b' }}>
                  {txn.type === 'wallet_funding' ? '+' : '-'}₦{parseFloat(txn.amount).toLocaleString()}
                </p>
                <span style={{ fontSize: '10px', padding: '2px 8px', borderRadius: '20px', fontWeight: '600', ...getStatusBadge(txn.status) }}>
                  {txn.status}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Bottom Nav */}
      <div style={{ position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)', width: '100%', maxWidth: '420px', background: '#ffffff', borderTop: '1px solid #e8f0f8', display: 'flex', justifyContent: 'space-around', padding: '10px 0', zIndex: 100 }}>
        {[
          { icon: '🏠', label: 'Home', path: '/dashboard' },
          { icon: '📶', label: 'Airtime', path: '/buy-airtime' },
          { icon: '📡', label: 'Data', path: '/buy-data' },
          { icon: '🎧', label: 'Support', path: '/support' },
          { icon: '👤', label: 'Profile', path: '/profile' },
        ].map((item) => (
          <button key={item.label} onClick={() => navigate(item.path)} style={{ background: 'transparent', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px', cursor: 'pointer', padding: '4px 8px' }}>
            <span style={{ fontSize: '18px' }}>{item.icon}</span>
            <span style={{ fontSize: '9px', color: '#5a7fa8', fontWeight: '600' }}>{item.label}</span>
          </button>
        ))}
      </div>

      <div style={{ height: '70px' }} />
    </div>
  )
}

export default Dashboard