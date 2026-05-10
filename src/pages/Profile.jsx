import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const Profile = () => {
  const navigate = useNavigate()
  const { profile, user, logout } = useAuth()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="app-container">
      <div style={{ background: '#0d2246', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'transparent', border: 'none', color: '#7aa3cc', fontSize: '20px', cursor: 'pointer' }}>←</button>
        <h2 style={{ color: '#ffffff', fontSize: '16px', fontWeight: '600' }}>My Profile</h2>
      </div>
      <div style={{ padding: '20px 16px' }}>
        <div style={{ background: 'linear-gradient(135deg, #0d2246, #1e3a5f)', borderRadius: '16px', padding: '24px', marginBottom: '24px', textAlign: 'center' }}>
          <div style={{ width: '64px', height: '64px', background: 'rgba(255,255,255,0.2)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px', fontSize: '24px', fontWeight: '700', color: '#ffffff' }}>
            {profile?.full_name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <h3 style={{ color: '#ffffff', fontSize: '18px', fontWeight: '700', marginBottom: '4px' }}>{profile?.full_name}</h3>
          <p style={{ color: '#7aa3cc', fontSize: '13px', marginBottom: '4px' }}>{user?.email}</p>
          <p style={{ color: '#7aa3cc', fontSize: '13px' }}>{profile?.phone}</p>
          <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '10px', padding: '10px', marginTop: '16px' }}>
            <p style={{ color: '#7aa3cc', fontSize: '11px' }}>Wallet Balance</p>
            <p style={{ color: '#ffffff', fontSize: '20px', fontWeight: '700' }}>
              ₦{parseFloat(profile?.wallet_balance || 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
            </p>
          </div>
        </div>
        <button onClick={() => navigate('/dashboard')} style={{ width: '100%', background: '#f0f5fb', color: '#0d2246', border: '1px solid #c5d5e8', borderRadius: '10px', padding: '14px', fontSize: '14px', fontWeight: '600', cursor: 'pointer', marginBottom: '10px' }}>
          ← Back to Dashboard
        </button>
        <button onClick={handleLogout} style={{ width: '100%', background: '#fdecea', color: '#c0392b', border: '1px solid #f5c6c6', borderRadius: '10px', padding: '14px', fontSize: '15px', fontWeight: '600', cursor: 'pointer' }}>
          🚪 Logout
        </button>
      </div>
    </div>
  )
}

export default Profile