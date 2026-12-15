import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../services/supabase'
import toast from 'react-hot-toast'
import { normalizePhone, isValidPhone } from '../utils/phone'

const networks = [
  { id: 'MTN', label: 'MTN', color: '#f5a623', bg: '#fff9f0' },
  { id: 'Airtel', label: 'Airtel', color: '#e02020', bg: '#fff5f5' },
  { id: 'Glo', label: 'Glo', color: '#008000', bg: '#f0fff0' },
  { id: '9mobile', label: '9mobile', color: '#006633', bg: '#f0fff5' },
]

const quickAmounts = [50, 100, 200, 500, 1000, 2000]

const BuyAirtime = () => {
  const navigate = useNavigate()
  const { user, profile, refreshProfile } = useAuth()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    network: '',
    phone: '',
    amount: '',
  })

  const handleNetworkSelect = (networkId) => {
    setForm({ ...form, network: networkId })
  }

  const handleBuy = async () => {
    if (!form.network) {
      toast.error('Please select a network')
      return
    }
    if (!isValidPhone(form.phone)) {
      toast.error('Enter a valid phone number')
      return
    }
    if (!form.amount || parseFloat(form.amount) < 50) {
      toast.error('Minimum airtime is ₦50')
      return
    }
    if (parseFloat(profile?.wallet_balance) < parseFloat(form.amount)) {
      toast.error('Insufficient wallet balance')
      return
    }

    // Navigate to PIN confirmation
    navigate('/pin-confirmation', {
      state: {
        type: 'airtime',
        network: form.network,
        phone: form.phone,
        amount: parseFloat(form.amount),
        description: `${form.network} ₦${form.amount} Airtime → ${form.phone}`,
      }
    })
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
          Buy Airtime
        </h2>
      </div>

      <div style={{ padding: '20px 16px' }}>

        {/* Wallet Balance */}
        <div style={{
          background: '#f0f5fb',
          borderRadius: '12px',
          padding: '12px 16px',
          marginBottom: '20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <p style={{ fontSize: '13px', color: '#5a7fa8' }}>Wallet Balance</p>
          <p style={{ fontSize: '15px', fontWeight: '700', color: '#0d2246' }}>
            ₦{parseFloat(profile?.wallet_balance || 0).toLocaleString('en-NG', {
              minimumFractionDigits: 2
            })}
          </p>
        </div>

        {/* Select Network */}
        <div style={{ marginBottom: '20px' }}>
          <p style={{
            fontSize: '13px',
            color: '#5a7fa8',
            fontWeight: '600',
            marginBottom: '10px',
          }}>
            Select Network
          </p>
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr 1fr',
            gap: '8px',
          }}>
            {networks.map((net) => (
              <button
                key={net.id}
                onClick={() => handleNetworkSelect(net.id)}
                style={{
                  background: form.network === net.id ? net.color : net.bg,
                  color: form.network === net.id ? '#ffffff' : net.color,
                  border: `2px solid ${net.color}`,
                  borderRadius: '10px',
                  padding: '10px 4px',
                  fontSize: '11px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}>
                {net.label}
              </button>
            ))}
          </div>
        </div>

        {/* Phone Number */}
        <div className="input-group">
          <label>Phone Number</label>
          <input
            type="tel"
            placeholder="08012345678"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: normalizePhone(e.target.value) })}
          />
        </div>

        {/* Amount */}
        <div className="input-group">
          <label>Amount (₦)</label>
          <input
            type="number"
            placeholder="Enter amount"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            style={{ fontSize: '18px', fontWeight: '600', textAlign: 'center' }}
          />
        </div>

        {/* Quick Amounts */}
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
              onClick={() => setForm({ ...form, amount: amt.toString() })}
              style={{
                background: form.amount === amt.toString() ? '#0d2246' : '#f0f5fb',
                color: form.amount === amt.toString() ? '#ffffff' : '#0d2246',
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

        {/* Summary */}
        {form.network && form.phone && form.amount && (
          <div style={{
            background: '#f0f5fb',
            borderRadius: '12px',
            padding: '14px',
            marginBottom: '20px',
            border: '1px solid #c5d5e8',
          }}>
            <p style={{
              fontSize: '12px',
              fontWeight: '600',
              color: '#5a7fa8',
              marginBottom: '8px',
            }}>
              Order Summary
            </p>
            {[
              { label: 'Network', value: form.network },
              { label: 'Phone', value: form.phone },
              { label: 'Amount', value: `₦${parseFloat(form.amount).toLocaleString()}` },
              { label: 'You Pay', value: `₦${parseFloat(form.amount).toLocaleString()}` },
            ].map((item) => (
              <div key={item.label} style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: '4px',
              }}>
                <span style={{ fontSize: '12px', color: '#5a7fa8' }}>{item.label}</span>
                <span style={{ fontSize: '12px', fontWeight: '600', color: '#0d2246' }}>
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Buy Button */}
        <button
          className="btn-primary"
          onClick={handleBuy}
          disabled={loading}
        >
          {loading ? 'Processing...' : 'Continue to PIN'}
        </button>

      </div>
    </div>
  )
}

export default BuyAirtime