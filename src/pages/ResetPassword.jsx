import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../services/supabase'
import toast from 'react-hot-toast'

const ResetPassword = () => {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    password: '',
    confirm_password: '',
  })

  useEffect(() => {
    // Check if we have a valid session from the reset link
    supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        console.log('Password recovery mode active')
      }
    })
  }, [])

  const handleReset = async () => {
    if (!form.password || !form.confirm_password) {
      toast.error('Please fill in all fields')
      return
    }
    if (form.password !== form.confirm_password) {
      toast.error('Passwords do not match')
      return
    }
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters')
      return
    }

    setLoading(true)
    const { error } = await supabase.auth.updateUser({
      password: form.password,
    })

    if (error) {
      toast.error(error.message)
    } else {
      toast.success('Password reset successfully!')
      navigate('/login')
    }
    setLoading(false)
  }

  return (
    <div className="app-container">
      <div style={{ background: '#0d2246', padding: '50px 20px 30px', textAlign: 'center' }}>
        <h1 style={{ fontSize: '36px', fontWeight: '700', color: '#ffffff', letterSpacing: '4px' }}>SIF</h1>
        <p style={{ color: '#7aa3cc', fontSize: '13px', marginTop: '6px' }}>Create new password</p>
      </div>

      <div style={{ padding: '30px 20px', background: '#ffffff', borderRadius: '24px 24px 0 0', marginTop: '-16px', minHeight: '70vh' }}>
        <h2 style={{ fontSize: '20px', fontWeight: '600', color: '#0d2246', marginBottom: '8px' }}>
          Reset Password
        </h2>
        <p style={{ fontSize: '13px', color: '#5a7fa8', marginBottom: '24px' }}>
          Enter your new password below.
        </p>

        <div className="input-group">
          <label>New Password</label>
          <input
            type="password"
            placeholder="Min. 6 characters"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </div>

        <div className="input-group">
          <label>Confirm New Password</label>
          <input
            type="password"
            placeholder="Repeat password"
            value={form.confirm_password}
            onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
          />
        </div>

        <button
          className="btn-primary"
          onClick={handleReset}
          disabled={loading}
        >
          {loading ? 'Resetting...' : 'Reset Password'}
        </button>
      </div>
    </div>
  )
}

export default ResetPassword