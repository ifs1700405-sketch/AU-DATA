import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../services/supabase'
import toast from 'react-hot-toast'

const BANK_DETAILS = {
  bankName: 'OPAY',
  accountName: 'Sani Ibrahim Funtua',
  accountNumber: '8169992202',
}

const FundWallet = () => {
  const navigate = useNavigate()
  const { user, profile, refreshProfile } = useAuth()
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState('transfer')
  const [loading, setLoading] = useState(false)
  const [transferred, setTransferred] = useState(false)

  const quickAmounts = [1000, 2000, 5000, 10000, 20000, 50000]

  const handleConfirmTransfer = async () => {
    if (!amount || parseFloat(amount) < 100) {
      toast.error('Minimum amount is ₦100')
      return
    }
    setLoading(true)

    const reference = `SIF-TRF-${Date.now()}-${user.id.slice(0, 8)}`

    await supabase.from('transactions').insert({
      user_id: user.id,
      type: 'wallet_funding',
      amount: parseFloat(amount),
      status: 'pending',
      reference: reference,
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
          <h3 style={{ fontSize: '20px', fontWeight: '700', color: '#0d2246', marginBottom: '8px' }}>
            Transfer Submitted!
          </h3>
          <p style={{ fontSize: '14px', color: '#5a7fa8', marginBottom: '20px' }}>
            Your wallet will be credited within 5-15 minutes after we confirm your transfer of ₦{parseFloat(amount).toLocaleString()}
          </p>
          <div style={{ background: '#fff5e0', border: '1px solid #f5d78e', borderRadius: '12px', padding: '14px', marginBottom: '24px' }}>
            <p style={{ fontSize: '13px', color: '#b07c00' }}>
              ⚠️ Make sure you transferred exactly <strong>₦{parseFloat(amount).toLocaleString()}</strong> to avoid delays
            </p>
          </div>
          <button className="btn-primary" onClick={() => navigate('/dashboard')}>
            Back to Dashboard
          </button>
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

        {/* Current Balance */}
        <div style={{ background: 'linear-gradient(135deg, #0d2246 0%, #1e3a5f 100%)', borderRadius: '16px', padding: '20px', marginBottom: '24px', textAlign: 'center' }}>
          <p style={{ color: '#7aa3cc', fontSize: '12px', marginBottom: '6px' }}>Current Balance</p>
          <h1 style={{ color: '#ffffff', fontSize: '28px', fontWeight: '700' }}>
            ₦{parseFloat(profile?.wallet_balance || 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
          </h1>
        </div>

        {/* Payment Method */}
        <p style={{ fontSize: '13px', color: '#5a7fa8', fontWeight: '600', marginBottom: '10px' }}>
          Select Payment Method
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '20px' }}>
          <button
            onClick={() => setMethod('transfer')}
            style={{ background: method === 'transfer' ? '#0d2246' : '#f0f5fb', color: method === 'transfer' ? '#ffffff' : '#0d2246', border: '1px solid #c5d5e8', borderRadius: '10px', padding: '12px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}>
            🏦 Bank Transfer
          </button>
          <button
            onClick={() => setMethod('paystack')}
            style={{ background: method === 'paystack' ? '#0d2246' : '#f0f5fb', color: method === 'paystack' ? '#ffffff' : '#0d2246', border: '1px solid #c5d5e8', borderRadius: '10px', padding: '12px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}>
            💳 Card/USSD
          </button>
        </div>

        {/* Amount Input */}
        <div className="input-group">
          <label>Enter Amount (₦)</label>
          <input
            type="number"
            placeholder="e.g. 5000"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            style={{ fontSize: '20px', textAlign: 'center', fontWeight: '600' }}
          />
        </div>

        {/* Quick Amounts */}
        <p style={{ fontSize: '12px', color: '#5a7fa8', marginBottom: '10px', fontWeight: '500' }}>Quick Select</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginBottom: '24px' }}>
          {quickAmounts.map((amt) => (
            <button
              key={amt}
              onClick={() => setAmount(amt.toString())}
              style={{ background: amount === amt.toString() ? '#0d2246' : '#f0f5fb', color: amount === amt.toString() ? '#ffffff' : '#0d2246', border: '1px solid #c5d5e8', borderRadius: '8px', padding: '10px 6px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}>
              ₦{amt.toLocaleString()}
            </button>
          ))}
        </div>

        {/* Bank Transfer Details */}
        {method === 'transfer' && (
          <div style={{ background: '#f0f5fb', borderRadius: '12px', padding: '16px', marginBottom: '20px', border: '1px solid #c5d5e8' }}>
            <p style={{ fontSize: '13px', fontWeight: '700', color: '#0d2246', marginBottom: '12px' }}>
              🏦 Transfer to this account:
            </p>
            {[
              { label: 'Bank Name', value: BANK_DETAILS.bankName },
              { label: 'Account Name', value: BANK_DETAILS.accountName },
              { label: 'Account Number', value: BANK_DETAILS.accountNumber },
              { label: 'Amount', value: amount ? `₦${parseFloat(amount).toLocaleString()}` : 'Enter amount above' },
            ].map((item) => (
              <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #e8f0f8' }}>
                <span style={{ fontSize: '12px', color: '#5a7fa8' }}>{item.label}</span>
                <span style={{ fontSize: '13px', fontWeight: '600', color: '#0d2246' }}>{item.value}</span>
              </div>
            ))}
            <button
              onClick={() => {
                navigator.clipboard.writeText(BANK_DETAILS.accountNumber)
                toast.success('Account number copied!')
              }}
              style={{ width: '100%', background: '#0d2246', color: '#ffffff', border: 'none', borderRadius: '8px', padding: '10px', fontSize: '13px', fontWeight: '600', cursor: 'pointer', marginTop: '12px' }}>
              📋 Copy Account Number
            </button>
            <div style={{ background: '#fff5e0', borderRadius: '8px', padding: '10px', marginTop: '10px' }}>
              <p style={{ fontSize: '11px', color: '#b07c00', textAlign: 'center' }}>
                ⚠️ After transferring, click the button below. Your wallet will be credited within 5-15 minutes.
              </p>
            </div>
          </div>
        )}

        {/* Paystack Coming Soon */}
        {method === 'paystack' && (
          <div style={{ background: '#f0f5fb', borderRadius: '12px', padding: '20px', marginBottom: '20px', textAlign: 'center', border: '1px solid #c5d5e8' }}>
            <p style={{ fontSize: '24px', marginBottom: '8px' }}>🚧</p>
            <p style={{ fontSize: '14px', fontWeight: '600', color: '#0d2246', marginBottom: '4px' }}>Coming Soon!</p>
            <p style={{ fontSize: '12px', color: '#5a7fa8' }}>Card and USSD payments will be available soon. Please use bank transfer for now.</p>
          </div>
        )}

        {/* Action Button */}
        {method === 'transfer' && (
          <button
            className="btn-primary"
            onClick={handleConfirmTransfer}
            disabled={loading || !amount}
          >
            {loading ? 'Submitting...' : `I Have Transferred ₦${amount ? parseFloat(amount).toLocaleString() : '0'}`}
          </button>
        )}

      </div>
    </div>
  )
}

export default FundWallet