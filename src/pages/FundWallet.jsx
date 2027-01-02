import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../services/supabase'
import toast from 'react-hot-toast'
import { Landmark, Smartphone, Copy, Clock, TriangleAlert, ShieldCheck, Lock, Loader2, RefreshCw, CheckCircle2 } from 'lucide-react'
import { PageHeader, PrimaryButton, money } from '../components/ui'
import { useSiteSettings } from '../services/siteSettings'
import AspfiyAccount from './AspfiyAccount'
import { feeText } from '../services/fundingFees'

const SIF_API = 'https://jsbeuqdwmokmcxywdjzn.supabase.co/functions/v1/sif-api'

const FundWallet = () => {
  const { settings } = useSiteSettings()
  const BANK_DETAILS = {
    bankName: settings.manual_bank_name,
    accountName: settings.manual_account_name,
    accountNumber: settings.manual_account_number,
  }
  
  const navigate = useNavigate()
  const { user, profile, refreshProfile } = useAuth()
  const [amount, setAmount] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingAccount, setLoadingAccount] = useState(true)
  const [virtualAccount, setVirtualAccount] = useState(null)
  const [accountPending, setAccountPending] = useState(false)
  const [method, setMethod] = useState('aspfiy')
  const [transferred, setTransferred] = useState(false)
  const [showKYC, setShowKYC] = useState(false)
  const [kycForm, setKycForm] = useState({
    idType: 'bvn',
    idNumber: '',
  })

  const quickAmounts = [1000, 2000, 3000, 4000, 5000, 10000]

  useEffect(() => {
    if (profile && method === 'virtual') {
      fetchVirtualAccount()
    }
  }, [profile, method])

  const fetchVirtualAccount = async () => {
    setLoadingAccount(true)
    try {
      if (profile?.virtual_account_number) {
        setVirtualAccount({
          account_number: profile.virtual_account_number,
          bank_name: profile.virtual_account_bank,
          account_name: profile.virtual_account_name,
        })
        setLoadingAccount(false)
        return
      }

      // Try creating account WITHOUT KYC first
      console.log('Attempting virtual account creation for:', profile?.email)

      const { data: { session } } = await supabase.auth.getSession()

      const response = await fetch(SIF_API, {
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
      console.log('Virtual account result:', result)

      if (result?.status === 'success' && result?.bankAccounts?.length > 0) {
        // Success without KYC!
        const account = result.bankAccounts[0]
        setVirtualAccount({
          account_number: account.accountNumber,
          bank_name: account.bankName,
          account_name: account.accountName,
        })

        await supabase
          .from('profiles')
          .update({
            virtual_account_number: account.accountNumber,
            virtual_account_bank: account.bankName,
            virtual_account_name: account.accountName,
          })
          .eq('id', user.id)

        toast.success('Virtual account created successfully! 🎉')
      } else {
        // Failed without KYC - PalmPay must require it now. Show KYC form.
        console.log('Account creation needs KYC - showing form')
        setShowKYC(true)
      }
    } catch (error) {
      console.log('Error:', error)
      setShowKYC(true)
    }
    setLoadingAccount(false)
  }

  const handleCreateVirtualAccount = async () => {
    if (!kycForm.idNumber || kycForm.idNumber.length !== 11) {
      toast.error(`Enter a valid 11-digit ${kycForm.idType.toUpperCase()}`)
      return
    }

    setLoading(true)
    try {
      console.log('Creating virtual account with KYC for:', profile?.email)

      const { data: { session } } = await supabase.auth.getSession()

      const response = await fetch(SIF_API, {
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
            idType: kycForm.idType,
            idNumber: kycForm.idNumber,
          }
        })
      })

      const result = await response.json()
      console.log('KYC virtual account result:', result)

      if (result?.status === 'success') {
        // Save ID to profile
        await supabase
          .from('profiles')
          .update({
            id_type: kycForm.idType,
            id_number: kycForm.idNumber,
          })
          .eq('id', user.id)

        if (result?.bankAccounts?.length > 0) {
          const account = result.bankAccounts[0]
          setVirtualAccount({
            account_number: account.accountNumber,
            bank_name: account.bankName,
            account_name: account.accountName,
          })

          await supabase
            .from('profiles')
            .update({
              virtual_account_number: account.accountNumber,
              virtual_account_bank: account.bankName,
              virtual_account_name: account.accountName,
            })
            .eq('id', user.id)

          setShowKYC(false)
          toast.success('Virtual account created successfully! 🎉')
        } else {
          setShowKYC(false)
          setAccountPending(true)
          toast('Account created! Bank account being assigned...', { icon: '⏳' })
        }
      } else {
        toast.error(result?.message || 'Could not create account. Please try again.')
      }
    } catch (error) {
      console.log('Error:', error)
      toast.error('Network error. Please try again.')
    }
    setLoading(false)
  }

  const checkAccountReady = async () => {
    setLoadingAccount(true)
    await refreshProfile()
    if (profile?.virtual_account_number) {
      setVirtualAccount({
        account_number: profile.virtual_account_number,
        bank_name: profile.virtual_account_bank,
        account_name: profile.virtual_account_name,
      })
      setAccountPending(false)
    } else {
      toast('Account still being set up. Please wait a moment.', { icon: '⏳' })
    }
    setLoadingAccount(false)
  }

  const handleManualTransfer = async () => {
    if (!amount || parseFloat(amount) < 1000) {
      toast.error('Minimum amount is ₦1,000')
      return
    }
    setLoading(true)
    const reference = `AU-TRF-${Date.now()}-${user.id.slice(0, 8)}`
    await supabase.from('transactions').insert({
      user_id: user.id,
      type: 'wallet_funding',
      amount: parseFloat(amount),
      status: 'pending',
      reference,
      description: `Wallet funding request - ₦${parseFloat(amount).toLocaleString()}`,
    })
    setLoading(false)
    setTransferred(true)
  }

  const copyNumber = (num) => {
    navigator.clipboard.writeText(num)
    toast.success('Account number copied!')
  }

  const AccountCard = ({ title, rows, number }) => (
    <div className="mb-5 rounded-2xl border border-navy-100 bg-navy-50 p-4">
      <p className="mb-3 flex items-center gap-2 text-[13px] font-bold text-navy-900">
        <Landmark size={16} /> {title}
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
        onClick={() => copyNumber(number)}
        className="flex w-full items-center justify-center gap-2 rounded-xl border-0 bg-navy-900 py-2.5 text-[13px] font-semibold text-white transition hover:bg-navy-800"
      >
        <Copy size={15} /> Copy account number
      </button>
    </div>
  )

  const Header = <PageHeader title="Fund wallet" onBack={() => navigate('/dashboard')} />

  if (transferred) {
    return (
      <div className="mx-auto min-h-screen w-full max-w-[420px] bg-white">
        {Header}
        <div className="px-5 pt-10 text-center">
          <div className="mx-auto mb-4 grid h-20 w-20 place-items-center rounded-full bg-amber-50 text-amber-600">
            <Clock size={40} strokeWidth={1.75} />
          </div>
          <h2 className="mb-2 text-xl font-extrabold text-navy-900">Transfer submitted!</h2>
          <p className="mb-5 text-sm text-navy-500">
            Your wallet will be credited within 5-15 minutes after we confirm your transfer of {money(amount)}
          </p>
          <div className="mb-6 flex items-start gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-left text-[13px] text-amber-800">
            <TriangleAlert size={16} className="mt-0.5 shrink-0" />
            <span>Make sure you transferred exactly <strong>{money(amount)}</strong> to avoid delays</span>
          </div>
          <PrimaryButton onClick={() => navigate('/dashboard')}>Back to dashboard</PrimaryButton>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto min-h-screen w-full max-w-[420px] bg-white pb-8">
      {Header}

      <div className="px-4 pt-5">
        <div className="mb-5 rounded-3xl bg-linear-to-br from-navy-900 to-navy-700 px-5 py-5 text-center text-white shadow-lg shadow-navy-900/20">
          <p className="mb-1 text-xs text-navy-200">Current balance</p>
          <p className="text-3xl font-extrabold">
            ₦{parseFloat(profile?.wallet_balance || 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
          </p>
        </div>

        <div className="mb-5 grid grid-cols-3 gap-1 rounded-2xl bg-navy-50 p-1">
          {[
            { id: 'aspfiy', label: 'Paga', icon: Landmark },
            { id: 'virtual', label: 'PalmPay', icon: Landmark },
            { id: 'manual', label: 'Manual', icon: Smartphone },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setMethod(id)}
              className={`flex items-center justify-center gap-2 rounded-xl border-0 py-2.5 text-xs font-semibold transition ${
                method === id ? 'bg-navy-900 text-white shadow' : 'bg-transparent text-navy-600'
              }`}
            >
              <Icon size={15} /> {label}
            </button>
          ))}
        </div>

        {method === 'virtual' && (
          <>
            {loadingAccount ? (
              <div className="mb-5 flex items-center justify-center gap-2 rounded-2xl bg-navy-50 py-8 text-[13px] text-navy-500">
                <Loader2 size={17} className="animate-spin" /> Loading your account...
              </div>
            ) : showKYC ? (
              <div className="mb-5 rounded-2xl border border-navy-100 bg-navy-50 p-4">
                <p className="mb-1 flex items-center gap-2 text-sm font-bold text-navy-900">
                  <ShieldCheck size={17} /> Identity verification required
                </p>
                <p className="mb-4 text-xs text-navy-500">
                  PalmPay now requires BVN or NIN verification to create your dedicated account
                </p>

                <p className="mb-2 text-[13px] font-semibold text-navy-900">Select ID type</p>
                <div className="mb-4 grid grid-cols-2 gap-2">
                  {['bvn', 'nin'].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setKycForm({ ...kycForm, idType: t })}
                      className={`rounded-xl border py-2.5 text-[13px] font-semibold uppercase transition ${
                        kycForm.idType === t ? 'border-navy-900 bg-navy-900 text-white' : 'border-navy-200 bg-white text-navy-900'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <label htmlFor="idnum" className="mb-1.5 block text-[13px] font-medium text-navy-600">
                  Enter your {kycForm.idType.toUpperCase()} (11 digits)
                </label>
                <input
                  id="idnum"
                  type="number"
                  inputMode="numeric"
                  placeholder={`Enter your ${kycForm.idType.toUpperCase()}`}
                  value={kycForm.idNumber}
                  onChange={(e) => setKycForm({ ...kycForm, idNumber: e.target.value })}
                  className="mb-4 w-full rounded-xl border border-navy-200 bg-white px-4 py-3 text-sm text-navy-900 outline-none transition placeholder:text-navy-300 focus:border-navy-900 focus:ring-4 focus:ring-navy-900/10"
                />

                <div className="mb-4 flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-[11px] text-amber-800">
                  <Lock size={13} className="mt-0.5 shrink-0" />
                  <span>Your {kycForm.idType.toUpperCase()} is encrypted and securely stored. It is only used for account verification.</span>
                </div>

                <PrimaryButton
                  onClick={handleCreateVirtualAccount}
                  loading={loading}
                  loadingText="Creating account..."
                  disabled={kycForm.idNumber.length !== 11}
                >
                  Create my virtual account
                </PrimaryButton>
              </div>
            ) : accountPending ? (
              <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-7 text-center">
                <Clock size={28} className="mx-auto mb-2 text-amber-600" />
                <p className="mb-1 text-sm font-bold text-navy-900">Account being created</p>
                <p className="mb-4 text-xs text-amber-800">
                  Your dedicated account is being set up. This usually takes 1-5 minutes.
                </p>
                <PrimaryButton onClick={checkAccountReady}>
                  <span className="flex items-center gap-2"><RefreshCw size={16} /> Check again</span>
                </PrimaryButton>
              </div>
            ) : virtualAccount ? (
              <>
                <AccountCard
                  title="Your personal account"
                  number={virtualAccount.account_number}
                  rows={[
                    { label: 'Bank name', value: virtualAccount.bank_name },
                    { label: 'Account name', value: virtualAccount.account_name },
                    { label: 'Account number', value: virtualAccount.account_number },
                  ]}
                />
                <div className="mb-5 flex items-start gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
                  <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
                  <span>Transfer any amount to this account and your wallet will be credited <strong>automatically!</strong> {feeText(settings, 'pp')}</span>
                </div>
              </>
            ) : (
              <div className="mb-5 rounded-2xl bg-navy-50 px-5 py-7 text-center">
                <TriangleAlert size={26} className="mx-auto mb-2 text-amber-600" />
                <p className="mb-1 text-sm font-bold text-navy-900">Account not ready</p>
                <p className="mb-4 text-xs text-navy-500">Could not create your virtual account. Please try again.</p>
                <PrimaryButton onClick={() => setShowKYC(true)}>
                  <span className="flex items-center gap-2"><RefreshCw size={16} /> Try again</span>
                </PrimaryButton>
              </div>
            )}
          </>
        )}

        {method === 'aspfiy' && <AspfiyAccount />}

        {method === 'manual' && (
          <>
            <AccountCard
              title="Transfer to this account"
              number={BANK_DETAILS.accountNumber}
              rows={[
                { label: 'Bank name', value: BANK_DETAILS.bankName },
                { label: 'Account name', value: BANK_DETAILS.accountName },
                { label: 'Account number', value: BANK_DETAILS.accountNumber },
              ]}
            />

            <label htmlFor="amt" className="mb-1.5 block text-[13px] font-medium text-navy-600">
              Amount you transferred (₦)
            </label>
            <input
              id="amt"
              type="number"
              inputMode="numeric"
              placeholder="Minimum 1,000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="mb-3 w-full rounded-xl border border-navy-200 bg-white py-3.5 text-center text-2xl font-bold text-navy-900 outline-none transition placeholder:text-base placeholder:font-normal placeholder:text-navy-300 focus:border-navy-900 focus:ring-4 focus:ring-navy-900/10"
            />

            <div className="mb-5 grid grid-cols-3 gap-2">
              {quickAmounts.map((amt) => {
                const active = amount === amt.toString()
                return (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setAmount(amt.toString())}
                    className={`rounded-xl border py-2.5 text-[13px] font-semibold transition active:scale-95 ${
                      active ? 'border-navy-900 bg-navy-900 text-white' : 'border-navy-100 bg-navy-50 text-navy-900'
                    }`}
                  >
                    ₦{amt.toLocaleString()}
                  </button>
                )
              })}
            </div>

            <div className="mb-5 flex items-start gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-xs text-amber-800">
              <TriangleAlert size={15} className="mt-0.5 shrink-0" />
              <span>Minimum manual transfer is ₦1,000. After transferring, tap the button below. Your wallet will be credited within 5-10 minutes.</span>
            </div>

            <PrimaryButton
              onClick={handleManualTransfer}
              loading={loading}
              loadingText="Submitting..."
              disabled={!amount}
            >
              I have transferred {money(amount || 0)}
            </PrimaryButton>
          </>
        )}
      </div>
    </div>
  )
}

export default FundWallet