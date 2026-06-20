import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase } from '../services/supabase'
import toast from 'react-hot-toast'

const Login = () => {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ email: '', password: '' })

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleLogin = async () => {
    if (!form.email || !form.password) {
      toast.error('Please fill in all fields')
      return
    }
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({
      email: form.email,
      password: form.password,
    })
    if (error) {
      toast.error(error.message)
    } else {
      toast.success('Welcome back!')
      sessionStorage.setItem('justLoggedIn', 'true')
      navigate('/dashboard')
    }
    setLoading(false)
  }

  return (
    <div className="app-container">
      <div style={{ background: '#0d2246', padding: '50px 20px 30px', textAlign: 'center' }}>
        <h1 style={{ fontSize: '36px', fontWeight: '700', color: '#ffffff', letterSpacing: '4px' }}>SIF</h1>
        <p style={{ color: '#7aa3cc', fontSize: '13px', marginTop: '6px' }}>Welcome back!</p>
      </div>
      <div style={{ padding: '30px 20px', background: '#ffffff', borderRadius: '24px 24px 0 0', marginTop: '-16px', minHeight: '70vh' }}>
        <h2 style={{ fontSize: '20px', fontWeight: '600', color: '#0d2246', marginBottom: '24px' }}>
          Login to your account
        </h2>
        <div className="input-group">
          <label>Email Address</label>
          <input
            type="email"
            name="email"
            placeholder="john@email.com"
            value={form.email}
            onChange={handleChange}
          />
        </div>
        <div className="input-group">
          <label>Password</label>
          <input
            type="password"
            name="password"
            placeholder="••••••••"
            value={form.password}
            onChange={handleChange}
          />
        </div>
        <div style={{ textAlign: 'right', marginBottom: '24px' }}>
          <Link to="/forgot-password" style={{ fontSize: '13px', color: '#0d2246', fontWeight: '500', textDecoration: 'none' }}>
            Forgot password?
          </Link>
        </div>
        <button className="btn-primary" onClick={handleLogin} disabled={loading}>
          {loading ? 'Logging in...' : 'Login'}
        </button>
        <p style={{ textAlign: 'center', fontSize: '13px', color: '#5a7fa8', marginTop: '20px' }}>
          Don't have an account?{' '}
          <Link to="/register" style={{ color: '#0d2246', fontWeight: '600', textDecoration: 'none' }}>
            Register
          </Link>
        </p>
      </div>
    </div>
  )
}

export default Login