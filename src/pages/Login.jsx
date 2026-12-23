import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase } from '../services/supabase'
import toast from 'react-hot-toast'
import { Mail, Lock } from 'lucide-react'
import { AuthLayout, Field, SubmitButton } from '../components/AuthLayout'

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
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to continue to SIF"
      footer={<>Don't have an account? <Link to="/register" className="font-semibold text-navy-900 no-underline">Register</Link></>}
    >
      <form onSubmit={(e) => { e.preventDefault(); handleLogin() }}>
        <Field label="Email address" icon={Mail} type="email" name="email" placeholder="john@email.com" autoComplete="email" value={form.email} onChange={handleChange} />
        <Field label="Password" icon={Lock} password name="password" placeholder="Enter your password" autoComplete="current-password" value={form.password} onChange={handleChange} />

        <div className="-mt-1 mb-6 text-right">
          <Link to="/forgot-password" className="text-[13px] font-medium text-navy-700 no-underline">Forgot password?</Link>
        </div>

        <SubmitButton loading={loading} loadingText="Logging in…">Log in</SubmitButton>
      </form>
    </AuthLayout>
  )
}

export default Login