import { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { Landmark, Copy, Loader2, RefreshCw, CheckCircle2, TriangleAlert } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { callApi } from '../services/api'
import { PrimaryButton } from '../components/ui'
import { useSiteSettings } from '../services/siteSettings' 
import { feeText } from '../services/fundingFees'

// The customer's own Paga account number (Aspfiy). It is created once, the first time they open this tab.
const AspfiyAccount = () => {
  const { profile, refreshProfile } = useAuth()
  const { settings } = useSiteSettings()  
  const [account, setAccount] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const started = useRef(false)

  const create = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await callApi('create_aspfiy_account', {})
      if (res?.status === 'success' && res.account) {
        setAccount(res.account)
        refreshProfile()
      } else {
        setError(res?.msg || res?.error || 'Could not create your account. Please try again.')
      }
    } catch {
      setError('Network error. Please try again.')
    }
    setLoading(false)
  }

  useEffect(() => {
    if (!profile || started.current) return
    started.current = true
    if (profile.aspfiy_account_number) {
      setAccount({
        account_number: profile.aspfiy_account_number,
        bank_name: profile.aspfiy_account_bank || 'Paga',
        account_name: profile.aspfiy_account_name,
      })
      setLoading(false)
    } else {
      create()
    }
  }, [profile])

  const copyNumber = () => {
    navigator.clipboard.writeText(account.account_number)
    toast.success('Account number copied!')
  }

  if (loading) {
    return (
      <div className="mb-5 flex items-center justify-center gap-2 rounded-2xl bg-navy-50 py-8 text-[13px] text-navy-500">
        <Loader2 size={17} className="animate-spin" /> Getting your account...
      </div>
    )
  }

  if (error || !account) {
    return (
      <div className="mb-5 rounded-2xl bg-navy-50 px-5 py-7 text-center">
        <TriangleAlert size={26} className="mx-auto mb-2 text-amber-600" />
        <p className="mb-1 text-sm font-bold text-navy-900">Account not ready</p>
        <p className="mb-4 text-xs text-navy-500">{error || 'Could not create your account. Please try again.'}</p>
        <PrimaryButton onClick={create}>
          <span className="flex items-center gap-2"><RefreshCw size={16} /> Try again</span>
        </PrimaryButton>
      </div>
    )
  }

  const rows = [
    { label: 'Bank name', value: account.bank_name },
    { label: 'Account name', value: account.account_name },
    { label: 'Account number', value: account.account_number },
  ]

  return (
    <>
      <div className="mb-5 rounded-2xl border border-navy-100 bg-navy-50 p-4">
        <p className="mb-3 flex items-center gap-2 text-[13px] font-bold text-navy-900">
          <Landmark size={16} /> Your personal account
        </p>
        <div className="mb-3 rounded-xl bg-white px-3.5">
          {rows.map((item, i) => (
            <div
              key={item.label}
              className={`flex items-center justify-between py-2.5 ${i < rows.length - 1 ? 'border-b border-navy-50' : ''}`}
            >
              <span className="text-xs text-navy-500">{item.label}</span>
              <span className="text-[13px] font-bold text-navy-900">{item.value}</span>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={copyNumber}
          className="flex w-full items-center justify-center gap-2 rounded-xl border-0 bg-navy-900 py-2.5 text-[13px] font-semibold text-white transition hover:bg-navy-800"
        >
          <Copy size={15} /> Copy account number
        </button>
      </div>
      <div className="mb-5 flex items-start gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
        <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
        <span>Transfer any amount to this account and your wallet will be credited <strong>automatically!</strong> {feeText(settings, 'asp')}</span>
      </div>
    </>
  )
}

export default AspfiyAccount