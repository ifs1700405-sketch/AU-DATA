import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase } from '../services/supabase'
import { assignDedicatedAccount } from '../services/paystack'
import toast from 'react-hot-toast'

const Register = () => {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    password: '',
    confirm_password: '',
  })

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleRegister = async () => {
    if (!form.full_name || !form.phone || !form.email || !form.password) {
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

    if (form.phone.length < 11) {
      toast.error('Enter a valid Nigerian phone number')
      return
    }

    setLoading(true)

    // Create auth user
    const { data, error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
    })

    if (error) {
      toast.error(error.message)
      setLoading(false)
      return
    }

    // Split full name
    const nameParts = form.full_name.trim().split(' ')
    const firstName = nameParts[0]
    const lastName = nameParts.slice(1).join(' ') || nameParts[0]

    // Create Paystack DVA
    const dvaResult = await assignDedicatedAccount({
      email: form.email,
      first_name: firstName,
      last_name: lastName,
      phone: form.phone,
    })

    console.log('DVA Result:', dvaResult)

    // Create profile
    const { error: profileError } = await supabase
      .from('profiles')
      .insert({
        id: data.user.id,
        full_name: form.full_name,
        phone: form.phone,
        email: form.email,
        wallet_balance: 0.00,
      })

    if (profileError) {
      console.log('Profile error:', profileError)
      toast.error(profileError.message)
    } else {
      toast.success('Account created successfully!')
      navigate('/dashboard')
    }

    setLoading(false)
  }

  return (
    <div className="app-container">
      {/* Header */}
      <div style={{
        background: '#0d2246',
        padding: '40px 20px 30px',
        textAlign: 'center',
      }}>
        <h1 style={{
          fontSize: '36px',
          fontWeight: '700',
          color: '#ffffff',
          letterSpacing: '4px',
        }}>
          SIF
        </h1>
        <p style={{ color: '#7aa3cc', fontSize: '13px', marginTop: '6px' }}>
          Create your account
        </p>
      </div>

      {/* Form */}
      <div style={{
        padding: '30px 20px',
        background: '#ffffff',
        borderRadius: '24px 24px 0 0',
        marginTop: '-16px',
        minHeight: '70vh',
      }}>
        <h2 style={{
          fontSize: '20px',
          fontWeight: '600',
          color: '#0d2246',
          marginBottom: '24px',
        }}>
          Get started for free
        </h2>

        <div className="input-group">
          <label>Full Name</label>
          <input
            type="text"
            name="full_name"
            placeholder="John Doe"
            value={form.full_name}
            onChange={handleChange}
          />
        </div>

        <div className="input-group">
          <label>Phone Number</label>
          <input
            type="tel"
            name="phone"
            placeholder="08012345678"
            value={form.phone}
            onChange={handleChange}
          />
        </div>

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
            placeholder="Min. 6 characters"
            value={form.password}
            onChange={handleChange}
          />
        </div>

        <div className="input-group">
          <label>Confirm Password</label>
          <input
            type="password"
            name="confirm_password"
            placeholder="••••••••"
            value={form.confirm_password}
            onChange={handleChange}
          />
        </div>

        <button
          className="btn-primary"
          onClick={handleRegister}
          disabled={loading}
        >
          {loading ? 'Creating account...' : 'Create Account'}
        </button>

        <p style={{
          textAlign: 'center',
          fontSize: '13px',
          color: '#5a7fa8',
          marginTop: '20px',
        }}>
          Already have an account?{' '}
          <Link to="/login" style={{
            color: '#0d2246',
            fontWeight: '600',
            textDecoration: 'none',
          }}>
            Login
          </Link>
        </p>
      </div>
    </div>
  )
}

export default Register