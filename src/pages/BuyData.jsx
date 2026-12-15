import { useState, useEffect } from 'react'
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

const mtnTypes = [
  { id: 'SME', label: 'SME', icon: '📶', desc: 'Cheapest rates' },
  { id: 'Gifting', label: 'Gifting', icon: '🎁', desc: 'MTN gifting plans' },
  { id: 'Data Share', label: 'Data Share', icon: '📡', desc: 'Share from SIM' },
]

const BuyData = () => {
  const navigate = useNavigate()
  const { user, profile } = useAuth()
  const [loading, setLoading] = useState(false)
  const [plans, setPlans] = useState([])
  const [loadingPlans, setLoadingPlans] = useState(false)
  const [form, setForm] = useState({
    network: '',
    mtnType: '',
    phone: '',
    plan: null,
  })

  useEffect(() => {
    if (form.network === 'MTN' && form.mtnType) {
      fetchPlans(form.network, form.mtnType)
    } else if (form.network && form.network !== 'MTN') {
      fetchPlans(form.network, null)
    }
  }, [form.network, form.mtnType])

  const fetchPlans = async (network, planType) => {
    setLoadingPlans(true)
    setForm(prev => ({ ...prev, plan: null }))

    let query = supabase
      .from('data_plans')
      .select('*')
      .eq('network', network)
      .eq('is_active', true)
      .order('selling_price', { ascending: true })

    if (planType) {
      query = query.eq('plan_type', planType)
    }

    const { data } = await query
    setPlans(data || [])
    setLoadingPlans(false)
  }

  const handleNetworkSelect = (networkId) => {
    setForm({ ...form, network: networkId, mtnType: '', plan: null })
    setPlans([])
  }

  const handleBuy = () => {
    if (!form.network) { toast.error('Please select a network'); return }
    if (form.network === 'MTN' && !form.mtnType) { toast.error('Please select data type'); return }
    if (!isValidPhone(form.phone)) { toast.error('Enter a valid phone number'); return }
    if (!form.plan) { toast.error('Please select a data plan'); return }
    if (parseFloat(profile?.wallet_balance) < parseFloat(form.plan.selling_price)) {
      toast.error('Insufficient wallet balance'); return
    }

    navigate('/pin-confirmation', {
      state: {
        type: 'data',
        network: form.network,
        phone: form.phone,
        amount: form.plan.selling_price,
        plan: form.plan,
        description: `${form.network} ${form.plan.plan_name} Data → ${form.phone}`,
      }
    })
  }

  return (
    <div className="app-container">
      <div style={{ background: '#0d2246', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'transparent', border: 'none', color: '#7aa3cc', fontSize: '20px', cursor: 'pointer' }}>←</button>
        <h2 style={{ color: '#ffffff', fontSize: '16px', fontWeight: '600' }}>Buy Data</h2>
      </div>

      <div style={{ padding: '20px 16px' }}>

        <div style={{ background: '#f0f5fb', borderRadius: '12px', padding: '12px 16px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <p style={{ fontSize: '13px', color: '#5a7fa8' }}>Wallet Balance</p>
          <p style={{ fontSize: '15px', fontWeight: '700', color: '#0d2246' }}>
            ₦{parseFloat(profile?.wallet_balance || 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
          </p>
        </div>

        {/* Select Network */}
        <p style={{ fontSize: '13px', color: '#5a7fa8', fontWeight: '600', marginBottom: '10px' }}>Select Network</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '8px', marginBottom: '20px' }}>
          {networks.map((net) => (
            <button
              key={net.id}
              onClick={() => handleNetworkSelect(net.id)}
              style={{ background: form.network === net.id ? net.color : net.bg, color: form.network === net.id ? '#ffffff' : net.color, border: `2px solid ${net.color}`, borderRadius: '10px', padding: '10px 4px', fontSize: '11px', fontWeight: '700', cursor: 'pointer', transition: 'all 0.2s' }}>
              {net.label}
            </button>
          ))}
        </div>

        {/* MTN Data Type Selection */}
        {form.network === 'MTN' && (
          <>
            <p style={{ fontSize: '13px', color: '#5a7fa8', fontWeight: '600', marginBottom: '10px' }}>Select Data Type</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginBottom: '20px' }}>
              {mtnTypes.map((type) => (
                <button
                  key={type.id}
                  onClick={() => setForm({ ...form, mtnType: type.id, plan: null })}
                  style={{ background: form.mtnType === type.id ? '#0d2246' : '#f0f5fb', color: form.mtnType === type.id ? '#ffffff' : '#0d2246', border: `2px solid ${form.mtnType === type.id ? '#0d2246' : '#c5d5e8'}`, borderRadius: '10px', padding: '12px 6px', fontSize: '11px', fontWeight: '700', cursor: 'pointer', textAlign: 'center', transition: 'all 0.2s' }}>
                  <div style={{ fontSize: '18px', marginBottom: '4px' }}>{type.icon}</div>
                  <div>{type.label}</div>
                  <div style={{ fontSize: '9px', opacity: 0.7, marginTop: '2px' }}>{type.desc}</div>
                </button>
              ))}
            </div>
          </>
        )}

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

        {/* Data Plans */}
        {(form.network && form.network !== 'MTN') || (form.network === 'MTN' && form.mtnType) ? (
          <div style={{ marginBottom: '20px' }}>
            <p style={{ fontSize: '13px', color: '#5a7fa8', fontWeight: '600', marginBottom: '10px' }}>Select Plan</p>
            {loadingPlans ? (
              <div style={{ textAlign: 'center', padding: '20px', color: '#5a7fa8', fontSize: '13px' }}>Loading plans...</div>
            ) : plans.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '20px', background: '#f0f5fb', borderRadius: '12px' }}>
                <p style={{ fontSize: '13px', color: '#5a7fa8' }}>No plans available yet</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {plans.map((plan) => (
                  <button
                    key={plan.id}
                    onClick={() => setForm({ ...form, plan })}
                    style={{ background: form.plan?.id === plan.id ? '#f0f5fb' : '#ffffff', border: `2px solid ${form.plan?.id === plan.id ? '#0d2246' : '#c5d5e8'}`, borderRadius: '12px', padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', transition: 'all 0.2s', textAlign: 'left' }}>
                    <div>
                      <p style={{ fontSize: '14px', fontWeight: '700', color: '#0d2246', marginBottom: '2px' }}>{plan.plan_name}</p>
                      <p style={{ fontSize: '11px', color: '#5a7fa8' }}>{plan.validity} • {plan.data_size}</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ fontSize: '16px', fontWeight: '700', color: '#0d2246' }}>₦{parseFloat(plan.selling_price).toLocaleString()}</p>
                      {form.plan?.id === plan.id && (
                        <span style={{ fontSize: '10px', background: '#0d2246', color: '#ffffff', padding: '2px 8px', borderRadius: '20px' }}>Selected ✓</span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : null}

        {/* Order Summary */}
        {form.plan && form.phone && (
          <div style={{ background: '#f0f5fb', borderRadius: '12px', padding: '14px', marginBottom: '20px', border: '1px solid #c5d5e8' }}>
            <p style={{ fontSize: '12px', fontWeight: '600', color: '#5a7fa8', marginBottom: '8px' }}>Order Summary</p>
            {[
              { label: 'Network', value: form.network },
              { label: 'Type', value: form.mtnType || 'Standard' },
              { label: 'Plan', value: form.plan.plan_name },
              { label: 'Validity', value: form.plan.validity },
              { label: 'Phone', value: form.phone },
              { label: 'Amount', value: `₦${parseFloat(form.plan.selling_price).toLocaleString()}` },
            ].map((item) => (
              <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ fontSize: '12px', color: '#5a7fa8' }}>{item.label}</span>
                <span style={{ fontSize: '12px', fontWeight: '600', color: '#0d2246' }}>{item.value}</span>
              </div>
            ))}
          </div>
        )}

        <button
          className="btn-primary"
          onClick={handleBuy}
          disabled={loading || !form.plan || !form.phone}
        >
          {loading ? 'Processing...' : 'Continue to PIN'}
        </button>

      </div>
    </div>
  )
}

export default BuyData