import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase } from '../services/supabase'
import toast from 'react-hot-toast'

const ForgotPassword = () => {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const handleReset = async () => {
    if (!email) {
      toast.error('Please enter your email address')
      return
    }

    setLoading(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: 'https://sifundata.vercel.app/reset-password',
    })

    if (error) {
      toast.error(error.message)
    } else {
      setSent(true)
    }
    setLoading(false)
  }

  if (sent) {
    return (
      <div className="app-container">
        <div style={{ background: '#0d2246', padding: '50px 20px 30px', textAlign: 'center' }}>
          <h1 style={{ fontSize: '36px', fontWeight: '700', color: '#ffffff', letterSpacing: '4px' }}>SIF</h1>
        </div>
        <div style={{ padding: '30px 20px', background: '#ffffff', borderRadius: '24px 24px 0 0', marginTop: '-16px', minHeight: '70vh', textAlign: 'center' }}>
          <div style={{ fontSize: '60px', marginBottom: '16px', marginTop: '30px' }}>📧</div>
          <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#0d2246', marginBottom: '10px' }}>
            Check Your Email
          </h2>
          <p style={{ fontSize: '14px', color: '#5a7fa8', marginBottom: '24px', lineHeight: '1.6' }}>
            We sent a password reset link to <strong>{email}</strong>. Click the link in the email to reset your password.
          </p>
          <div style={{ background: '#fff5e0', border: '1px solid #f5d78e', borderRadius: '12px', padding: '14px', marginBottom: '24px' }}>
            <p style={{ fontSize: '12px', color: '#b07c00' }}>
              ⚠️ If you don't see the email, check your spam folder
            </p>
          </div>
          <button className="btn-primary" onClick={() => navigate('/login')}>
            Back to Login
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="app-container">
      <div style={{ background: '#0d2246', padding: '50px 20px 30px', textAlign: 'center' }}>
        <h1 style={{ fontSize: '36px', fontWeight: '700', color: '#ffffff', letterSpacing: '4px' }}>SIF</h1>
        <p style={{ color: '#7aa3cc', fontSize: '13px', marginTop: '6px' }}>Reset your password</p>
      </div>

      <div style={{ padding: '30px 20px', background: '#ffffff', borderRadius: '24px 24px 0 0', marginTop: '-16px', minHeight: '70vh' }}>
        <h2 style={{ fontSize: '20px', fontWeight: '600', color: '#0d2246', marginBottom: '8px' }}>
          Forgot Password?
        </h2>
        <p style={{ fontSize: '13px', color: '#5a7fa8', marginBottom: '24px' }}>
          Enter your email address and we'll send you a link to reset your password.
        </p>

        <div className="input-group">
          <label>Email Address</label>
          <input
            type="email"
            placeholder="john@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <button
          className="btn-primary"
          onClick={handleReset}
          disabled={loading}
          style={{ marginBottom: '16px' }}
        >
          {loading ? 'Sending...' : 'Send Reset Link'}
        </button>

        <p style={{ textAlign: 'center', fontSize: '13px', color: '#5a7fa8' }}>
          Remember your password?{' '}
          <Link to="/login" style={{ color: '#0d2246', fontWeight: '600', textDecoration: 'none' }}>
            Login
          </Link>
        </p>
      </div>
    </div>
  )
}

export default ForgotPassword