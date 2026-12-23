import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase } from '../services/supabase'

import toast from 'react-hot-toast'
import { User, Phone, Mail, Lock } from 'lucide-react'
import { AuthLayout, Field, SubmitButton } from '../components/AuthLayout'
import { normalizePhone, isValidPhone } from '../utils/phone'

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

  // Accepts 0816 999 2202, +234 816 999 2202, 2348169992202 ... and cleans it to 08169992202
  const handlePhoneChange = (e) => {
    setForm({ ...form, phone: normalizePhone(e.target.value) })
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

    if (!isValidPhone(form.phone)) {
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
    <AuthLayout
      title="Create your account"
      subtitle="Buy airtime and data in seconds"
      footer={<>Already have an account? <Link to="/login" className="font-semibold text-navy-900 no-underline">Log in</Link></>}
    >
      <form onSubmit={(e) => { e.preventDefault(); handleRegister() }}>
        <Field label="Full name" icon={User} name="full_name" placeholder="John Doe" autoComplete="name" value={form.full_name} onChange={handleChange} />
        <Field label="Phone number" icon={Phone} type="tel" inputMode="numeric" name="phone" placeholder="08012345678" autoComplete="tel" value={form.phone} onChange={handlePhoneChange} />
        <Field label="Email address" icon={Mail} type="email" name="email" placeholder="john@email.com" autoComplete="email" value={form.email} onChange={handleChange} />
        <Field label="Password" icon={Lock} password name="password" placeholder="Min. 6 characters" autoComplete="new-password" value={form.password} onChange={handleChange} />
        <Field label="Confirm password" icon={Lock} password name="confirm_password" placeholder="Repeat your password" autoComplete="new-password" value={form.confirm_password} onChange={handleChange} />

        <div className="mt-2">
          <SubmitButton loading={loading} loadingText="Creating account…">Create account</SubmitButton>
        </div>
      </form>
    </AuthLayout>
  )
}

export default Register