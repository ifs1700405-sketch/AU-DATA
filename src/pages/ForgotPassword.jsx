import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase } from '../services/supabase'
import toast from 'react-hot-toast'
import { Mail, MailCheck, TriangleAlert } from 'lucide-react'
import { AuthLayout, Field, SubmitButton } from '../components/AuthLayout'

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
      redirectTo: 'https://audatasub.vercel.app//reset-password',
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
      <AuthLayout title="Check your email">
        <div className="flex flex-1 flex-col items-center text-center">
          <div className="mb-5 grid h-20 w-20 place-items-center rounded-full bg-navy-50 text-navy-900 ring-1 ring-navy-100">
            <MailCheck size={36} strokeWidth={1.7} />
          </div>
          <p className="mb-6 text-sm leading-relaxed text-navy-500">
            We sent a password reset link to <strong className="text-navy-900">{email}</strong>. Open the email and tap the link to choose a new password.
          </p>
          <div className="mb-8 flex w-full items-start gap-2.5 rounded-xl bg-amber-50 p-3.5 text-left text-xs text-amber-800 ring-1 ring-amber-600/20">
            <TriangleAlert size={16} className="mt-px shrink-0" />
            If you don't see the email, check your spam folder.
          </div>
          <button
            onClick={() => navigate('/login')}
            className="w-full rounded-xl border-0 bg-navy-900 py-3.5 text-[15px] font-semibold text-white shadow-lg shadow-navy-900/20 transition hover:bg-navy-800 active:scale-[0.99]"
          >
            Back to login
          </button>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Forgot password?"
      subtitle="Enter your email and we'll send you a reset link"
      footer={<>Remember your password? <Link to="/login" className="font-semibold text-navy-900 no-underline">Log in</Link></>}
    >
      <form onSubmit={(e) => { e.preventDefault(); handleReset() }}>
        <Field label="Email address" icon={Mail} type="email" placeholder="john@email.com" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <SubmitButton loading={loading} loadingText="Sending…">Send reset link</SubmitButton>
      </form>
    </AuthLayout>
  )
}

export default ForgotPassword