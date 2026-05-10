import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../services/supabase'
import toast from 'react-hot-toast'

const FundWallet = () => {
  const navigate = useNavigate()
  const { user, profile, refreshProfile } = useAuth()
  const [amount, setAmount] = useState('')
  const [loading, setLoading] = useState(false)

  const quickAmounts = [1000, 2000, 5000, 10000, 20000, 50000]

  const handlePayment = async () => {
    if (!amount || parseFloat(amount) < 100) {
      toast.error('Minimum amount is ₦100')
      return
    }

    setLoading(true)

    try {
      // Generate unique reference
      const reference = `SIF-${Date.now()}-${user.id.slice(0, 8)}`

      // Initialize PaymentPoint payment
      // NOTE: Replace with real PaymentPoint initialization when live keys are ready
      // For now we simulate the payment flow

      // TODO: Replace this block with real PaymentPoint SDK when live
      // Simulating payment for development
      const simulatePayment = async () => {
        // Record pending transaction
        await supabase.from('transactions').insert({
          user_id: user.id,
          type: 'wallet_funding',
          amount: parseFloat(amount),
          status: 'pending',
          reference: reference,
          description: `Wallet funding - ₦${parseFloat(amount).toLocaleString()}`,
        })

        // Simulate success after 2 seconds
        setTimeout(async () => {
          // Update wallet balance
          await supabase
            .from('profiles')
            .update({
              wallet_balance: parseFloat(profile.wallet_balance) + parseFloat(amount)
            })
            .eq('id', user.id)

          // Update transaction status
          await supabase
            .from('transactions')
            .update({ status: 'success' })
            .eq('reference', reference)

          await refreshProfile()
          toast.success(`₦${parseFloat(amount).toLocaleString()} added to your wallet!`)
          setLoading(false)
          navigate('/dashboard')
        }, 2000)
      }

      await simulatePayment()

    } catch (error) {
      toast.error('Payment failed. Please try again.')
      setLoading(false)
    }
  }

  return (
    <div className="app-container">

      {/* Header */}
      <div style={{
        background: '#0d2246',
        padding: '16px 20px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
      }}>
        <button
          onClick={() => navigate('/dashboard')}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#7aa3cc',
            fontSize: '20px',
            cursor: 'pointer',
          }}>
          ←
        </button>
        <h2 style={{ color: '#ffffff', fontSize: '16px', fontWeight: '600' }}>
          Fund Wallet
        </h2>
      </div>

      <div style={{ padding: '20px 16px' }}>

        {/* Current Balance */}
        <div style={{
          background: 'linear-gradient(135deg, #0d2246 0%, #1e3a5f 100%)',
          borderRadius: '16px',
          padding: '20px',
          marginBottom: '24px',
          textAlign: 'center',
        }}>
          <p style={{ color: '#7aa3cc', fontSize: '12px', marginBottom: '6px' }}>
            Current Balance
          </p>
          <h1 style={{
            color: '#ffffff',
            fontSize: '28px',
            fontWeight: '700',
          }}>
            ₦{parseFloat(profile?.wallet_balance || 0).toLocaleString('en-NG', {
              minimumFractionDigits: 2
            })}
          </h1>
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

        {/* Quick Amount Buttons */}
        <p style={{
          fontSize: '12px',
          color: '#5a7fa8',
          marginBottom: '10px',
          fontWeight: '500',
        }}>
          Quick Select
        </p>
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: '8px',
          marginBottom: '24px',
        }}>
          {quickAmounts.map((amt) => (
            <button
              key={amt}
              onClick={() => setAmount(amt.toString())}
              style={{
                background: amount === amt.toString() ? '#0d2246' : '#f0f5fb',
                color: amount === amt.toString() ? '#ffffff' : '#0d2246',
                border: '1px solid #c5d5e8',
                borderRadius: '8px',
                padding: '10px 6px',
                fontSize: '12px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}>
              ₦{amt.toLocaleString()}
            </button>
          ))}
        </div>

        {/* Payment Methods Info */}
        <div style={{
          background: '#f0f5fb',
          borderRadius: '12px',
          padding: '14px',
          marginBottom: '24px',
        }}>
          <p style={{
            fontSize: '12px',
            color: '#5a7fa8',
            fontWeight: '600',
            marginBottom: '8px',
          }}>
            Payment Methods Available
          </p>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {['💳 Card', '🏦 Bank Transfer', '📱 USSD'].map((method) => (
              <span key={method} style={{
                background: '#ffffff',
                border: '1px solid #c5d5e8',
                borderRadius: '6px',
                padding: '4px 10px',
                fontSize: '11px',
                color: '#0d2246',
                fontWeight: '500',
              }}>
                {method}
              </span>
            ))}
          </div>
        </div>

        {/* Notice */}
        <div style={{
          background: '#fff5e0',
          border: '1px solid #f5d78e',
          borderRadius: '10px',
          padding: '12px',
          marginBottom: '24px',
        }}>
          <p style={{ fontSize: '12px', color: '#b07c00' }}>
            ⚠️ <strong>Test Mode:</strong> Payment gateway will be connected when app goes live. Funding is simulated for now.
          </p>
        </div>

        {/* Pay Button */}
        <button
          className="btn-primary"
          onClick={handlePayment}
          disabled={loading || !amount}
        >
          {loading ? 'Processing...' : `Fund ₦${amount ? parseFloat(amount).toLocaleString() : '0'}`}
        </button>

      </div>
    </div>
  )
}

export default FundWallet