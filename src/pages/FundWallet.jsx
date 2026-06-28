import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../services/supabase'
import toast from 'react-hot-toast'

const BANK_DETAILS = {
  bankName: 'PALMPAY',
  accountName: 'Sani Ibrahim Funtua',
  accountNumber: '8169992202',
}

const SIF_API = 'https://yxevjqjbiyrvteimrbrz.supabase.co/functions/v1/sif-api'

const FundWallet = () => {
  const navigate = useNavigate()
  const { user, profile, refreshProfile } = useAuth()
  const [amount, setAmount] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingAccount, setLoadingAccount] = useState(true)
  const [virtualAccount, setVirtualAccount] = useState(null)
  const [accountPending, setAccountPending] = useState(false)
  const [method, setMethod] = useState('virtual')
  const [transferred, setTransferred] = useState(false)
  const [showKYC, setShowKYC] = useState(false)
  const [kycForm, setKycForm] = useState({
    idType: 'bvn',
    idNumber: '',
  })

  const quickAmounts = [1000, 2000, 3000, 4000, 5000, 10000]

  useEffect(() => {
    if (profile) {
      fetchVirtualAccount()
    }
  }, [profile])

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
    const reference = `SIF-TRF-${Date.now()}-${user.id.slice(0, 8)}`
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

  if (transferred) {
    return (
      <div className="app-container">
        <div style={{ background: '#0d2246', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button onClick={() => navigate('/dashboard')} style={{ background: 'transparent', border: 'none', color: '#7aa3cc', fontSize: '20px', cursor: 'pointer' }}>←</button>
          <h2 style={{ color: '#ffffff', fontSize: '16px', fontWeight: '600' }}>Fund Wallet</h2>
        </div>
        <div style={{ padding: '30px 20px', textAlign: 'center' }}>
          <div style={{ fontSize: '60px', marginBottom: '16px' }}>⏳</div>
          <h3 style={{ fontSize: '20px', fontWeight: '700', color: '#0d2246', marginBottom: '8px' }}>Transfer Submitted!</h3>
          <p style={{ fontSize: '14px', color: '#5a7fa8', marginBottom: '20px' }}>
            Your wallet will be credited within 5-15 minutes after we confirm your transfer of ₦{parseFloat(amount).toLocaleString()}
          </p>
          <div style={{ background: '#fff5e0', border: '1px solid #f5d78e', borderRadius: '12px', padding: '14px', marginBottom: '24px' }}>
            <p style={{ fontSize: '13px', color: '#b07c00' }}>
              ⚠️ Make sure you transferred exactly <strong>₦{parseFloat(amount).toLocaleString()}</strong> to avoid delays
            </p>
          </div>
          <button className="btn-primary" onClick={() => navigate('/dashboard')}>Back to Dashboard</button>
        </div>
      </div>
    )
  }

  return (
    <div className="app-container">
      <div style={{ background: '#0d2246', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'transparent', border: 'none', color: '#7aa3cc', fontSize: '20px', cursor: 'pointer' }}>←</button>
        <h2 style={{ color: '#ffffff', fontSize: '16px', fontWeight: '600' }}>Fund Wallet</h2>
      </div>

      <div style={{ padding: '20px 16px' }}>

        <div style={{ background: 'linear-gradient(135deg, #0d2246 0%, #1e3a5f 100%)', borderRadius: '16px', padding: '20px', marginBottom: '24px', textAlign: 'center' }}>
          <p style={{ color: '#7aa3cc', fontSize: '12px', marginBottom: '6px' }}>Current Balance</p>
          <h1 style={{ color: '#ffffff', fontSize: '28px', fontWeight: '700' }}>
            ₦{parseFloat(profile?.wallet_balance || 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
          </h1>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '20px' }}>
          <button onClick={() => setMethod('virtual')} style={{ background: method === 'virtual' ? '#0d2246' : '#f0f5fb', color: method === 'virtual' ? '#ffffff' : '#0d2246', border: '1px solid #c5d5e8', borderRadius: '10px', padding: '12px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}>
            🏦 Virtual Account
          </button>
          <button onClick={() => setMethod('manual')} style={{ background: method === 'manual' ? '#0d2246' : '#f0f5fb', color: method === 'manual' ? '#ffffff' : '#0d2246', border: '1px solid #c5d5e8', borderRadius: '10px', padding: '12px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}>
            📱 Manual Transfer
          </button>
        </div>

        {method === 'virtual' && (
          <>
            {loadingAccount ? (
              <div style={{ textAlign: 'center', padding: '30px', background: '#f0f5fb', borderRadius: '12px', marginBottom: '20px' }}>
                <p style={{ fontSize: '13px', color: '#5a7fa8' }}>⏳ Loading your account...</p>
              </div>
            ) : showKYC ? (
              <div style={{ background: '#f0f5fb', borderRadius: '12px', padding: '16px', marginBottom: '20px', border: '1px solid #c5d5e8' }}>
                <p style={{ fontSize: '14px', fontWeight: '700', color: '#0d2246', marginBottom: '4px' }}>
                  🔐 Identity Verification Required
                </p>
                <p style={{ fontSize: '12px', color: '#5a7fa8', marginBottom: '16px' }}>
                  PalmPay now requires BVN or NIN verification to create your dedicated account
                </p>

                <p style={{ fontSize: '13px', fontWeight: '600', color: '#0d2246', marginBottom: '8px' }}>
                  Select ID Type
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '16px' }}>
                  <button
                    onClick={() => setKycForm({ ...kycForm, idType: 'bvn' })}
                    style={{ background: kycForm.idType === 'bvn' ? '#0d2246' : '#ffffff', color: kycForm.idType === 'bvn' ? '#ffffff' : '#0d2246', border: '1px solid #c5d5e8', borderRadius: '8px', padding: '10px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}>
                    BVN
                  </button>
                  <button
                    onClick={() => setKycForm({ ...kycForm, idType: 'nin' })}
                    style={{ background: kycForm.idType === 'nin' ? '#0d2246' : '#ffffff', color: kycForm.idType === 'nin' ? '#ffffff' : '#0d2246', border: '1px solid #c5d5e8', borderRadius: '8px', padding: '10px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}>
                    NIN
                  </button>
                </div>

                <div className="input-group">
                  <label>Enter your {kycForm.idType.toUpperCase()} (11 digits)</label>
                  <input
                    type="number"
                    placeholder={`Enter your ${kycForm.idType.toUpperCase()}`}
                    value={kycForm.idNumber}
                    onChange={(e) => setKycForm({ ...kycForm, idNumber: e.target.value })}
                    maxLength={11}
                  />
                </div>

                <div style={{ background: '#fff5e0', borderRadius: '8px', padding: '10px', marginBottom: '16px' }}>
                  <p style={{ fontSize: '11px', color: '#b07c00' }}>
                    🔒 Your {kycForm.idType.toUpperCase()} is encrypted and securely stored. It is only used for account verification.
                  </p>
                </div>

                <button
                  className="btn-primary"
                  onClick={handleCreateVirtualAccount}
                  disabled={loading || kycForm.idNumber.length !== 11}
                >
                  {loading ? 'Creating Account...' : 'Create My Virtual Account'}
                </button>
              </div>
            ) : accountPending ? (
              <div style={{ textAlign: 'center', padding: '30px', background: '#fff5e0', borderRadius: '12px', marginBottom: '20px', border: '1px solid #f5d78e' }}>
                <p style={{ fontSize: '24px', marginBottom: '8px' }}>⏳</p>
                <p style={{ fontSize: '14px', fontWeight: '600', color: '#0d2246', marginBottom: '4px' }}>Account Being Created</p>
                <p style={{ fontSize: '12px', color: '#b07c00', marginBottom: '16px' }}>
                  Your dedicated account is being set up. This usually takes 1-5 minutes.
                </p>
                <button onClick={checkAccountReady} className="btn-primary">
                  🔄 Check Again
                </button>
              </div>
            ) : virtualAccount ? (
              <div style={{ background: '#f0f5fb', borderRadius: '12px', padding: '16px', marginBottom: '20px', border: '1px solid #c5d5e8' }}>
                <p style={{ fontSize: '13px', fontWeight: '700', color: '#0d2246', marginBottom: '12px' }}>
                  🏦 Your Personal Account
                </p>
                <div style={{ background: '#ffffff', borderRadius: '10px', padding: '14px', marginBottom: '12px' }}>
                  {[
                    { label: 'Bank Name', value: virtualAccount.bank_name },
                    { label: 'Account Name', value: virtualAccount.account_name },
                    { label: 'Account Number', value: virtualAccount.account_number },
                  ].map((item) => (
                    <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #f0f5fb' }}>
                      <span style={{ fontSize: '12px', color: '#5a7fa8' }}>{item.label}</span>
                      <span style={{ fontSize: '13px', fontWeight: '700', color: '#0d2246' }}>{item.value}</span>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(virtualAccount.account_number)
                    toast.success('Account number copied!')
                  }}
                  style={{ width: '100%', background: '#0d2246', color: '#ffffff', border: 'none', borderRadius: '8px', padding: '10px', fontSize: '13px', fontWeight: '600', cursor: 'pointer', marginBottom: '10px' }}>
                  📋 Copy Account Number
                </button>
                <div style={{ background: '#e6f5ee', borderRadius: '8px', padding: '10px' }}>
                  <p style={{ fontSize: '11px', color: '#1a7f4b', textAlign: 'center' }}>
                    ✅ Transfer any amount to this account and your wallet will be credited <strong>automatically!</strong>
                  </p>
                </div>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '30px', background: '#f0f5fb', borderRadius: '12px', marginBottom: '20px' }}>
                <p style={{ fontSize: '24px', marginBottom: '8px' }}>⚠️</p>
                <p style={{ fontSize: '14px', fontWeight: '600', color: '#0d2246', marginBottom: '4px' }}>Account Not Ready</p>
                <p style={{ fontSize: '12px', color: '#5a7fa8', marginBottom: '16px' }}>Could not create your virtual account. Please try again.</p>
                <button onClick={() => setShowKYC(true)} className="btn-primary">🔄 Try Again</button>
              </div>
            )}
          </>
        )}

        {method === 'manual' && (
          <>
            <div style={{ background: '#f0f5fb', borderRadius: '12px', padding: '16px', marginBottom: '20px', border: '1px solid #c5d5e8' }}>
              <p style={{ fontSize: '13px', fontWeight: '700', color: '#0d2246', marginBottom: '12px' }}>
                🏦 Transfer to this account:
              </p>
              <div style={{ background: '#ffffff', borderRadius: '10px', padding: '14px', marginBottom: '12px' }}>
                {[
                  { label: 'Bank Name', value: BANK_DETAILS.bankName },
                  { label: 'Account Name', value: BANK_DETAILS.accountName },
                  { label: 'Account Number', value: BANK_DETAILS.accountNumber },
                ].map((item) => (
                  <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #f0f5fb' }}>
                    <span style={{ fontSize: '12px', color: '#5a7fa8' }}>{item.label}</span>
                    <span style={{ fontSize: '13px', fontWeight: '700', color: '#0d2246' }}>{item.value}</span>
                  </div>
                ))}
              </div>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(BANK_DETAILS.accountNumber)
                  toast.success('Account number copied!')
                }}
                style={{ width: '100%', background: '#0d2246', color: '#ffffff', border: 'none', borderRadius: '8px', padding: '10px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}>
                📋 Copy Account Number
              </button>
            </div>

            <div className="input-group">
              <label>Enter Amount You Transferred (₦)</label>
              <input
                type="number"
                placeholder="Minimum 1,000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                style={{ fontSize: '20px', textAlign: 'center', fontWeight: '600' }}
              />
            </div>

            <p style={{ fontSize: '12px', color: '#5a7fa8', marginBottom: '10px', fontWeight: '500' }}>Quick Select</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginBottom: '20px' }}>
              {quickAmounts.map((amt) => (
                <button
                  key={amt}
                  onClick={() => setAmount(amt.toString())}
                  style={{ background: amount === amt.toString() ? '#0d2246' : '#f0f5fb', color: amount === amt.toString() ? '#ffffff' : '#0d2246', border: '1px solid #c5d5e8', borderRadius: '8px', padding: '10px 6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}>
                  ₦{amt.toLocaleString()}
                </button>
              ))}
            </div>

            <div style={{ background: '#fff5e0', border: '1px solid #f5d78e', borderRadius: '10px', padding: '12px', margin: '20px 0' }}>
              <p style={{ fontSize: '12px', color: '#b07c00' }}>
                ⚠️ Minimum manual transfer is ₦1,000. After transferring, click below. Your wallet will be credited within 5-10 minutes.
              </p>
            </div>

            <button
              className="btn-primary"
              onClick={handleManualTransfer}
              disabled={loading || !amount}
            >
              {loading ? 'Submitting...' : `I Have Transferred ₦${amount ? parseFloat(amount).toLocaleString() : '0'}`}
            </button>
          </>
        )}
      </div>
    </div>
  )
}

export default FundWallet