import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../services/supabase'
import toast from 'react-hot-toast'

const formatPhone = (phone) => {
  if (phone.startsWith('234')) return phone
  if (phone.startsWith('0')) return '234' + phone.slice(1)
  return '234' + phone
}

const EDGE_FUNCTION_URL = 'https://yxevjqjbiyrvteimrbrz.supabase.co/functions/v1/clever-action'
const SUPABASE_KEY = 'sb_publishable_3nZT4s2nMhNJZ5a2aXh-YA_qL3d-hk9'

const PinConfirmation = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, profile, refreshProfile } = useAuth()
  const [pin, setPin] = useState(['', '', '', ''])
  const [loading, setLoading] = useState(false)
  const [isSettingPin, setIsSettingPin] = useState(!profile?.pin)

  const transactionData = location.state

  const handlePinInput = (value, index) => {
    const newPin = [...pin]
    newPin[index] = value
    setPin(newPin)
    if (value && index < 3) {
      document.getElementById(`pin-${index + 1}`).focus()
    }
  }

  const handleKeyDown = (e, index) => {
    if (e.key === 'Backspace' && !pin[index] && index > 0) {
      document.getElementById(`pin-${index - 1}`).focus()
    }
  }

  const handleSetPin = async () => {
    const pinValue = pin.join('')
    if (pinValue.length < 4) {
      toast.error('Enter a 4-digit PIN')
      return
    }
    setLoading(true)
    const { error } = await supabase
      .from('profiles')
      .update({ pin: pinValue })
      .eq('id', user.id)
    if (error) {
      toast.error('Could not set PIN')
    } else {
      toast.success('PIN set successfully!')
      await refreshProfile()
      setIsSettingPin(false)
      setPin(['', '', '', ''])
    }
    setLoading(false)
  }

  const goToResult = (success, message) => {
    navigate('/transaction-result', {
      state: {
        success,
        message,
        amount: transactionData.amount,
        description: transactionData.description,
        type: transactionData.type,
      }
    })
  }

  const processAirtime = async (reference) => {
    try {
      const formattedPhone = formatPhone(transactionData.phone)

      const response = await fetch(EDGE_FUNCTION_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${SUPABASE_KEY}`,
        },
        body: JSON.stringify({
          type: 'airtime',
          phone: formattedPhone,
          network: transactionData.network,
          amount: parseFloat(transactionData.amount),
        })
      })

      const smeResult = await response.json()
      console.log('SMEPlug airtime response:', smeResult)

      const isSuccess = smeResult.status === true

      if (isSuccess) {
        await supabase
          .from('profiles')
          .update({
            wallet_balance: parseFloat(profile.wallet_balance) - parseFloat(transactionData.amount)
          })
          .eq('id', user.id)

        await supabase.from('transactions').insert({
          user_id: user.id,
          type: 'airtime',
          network: transactionData.network,
          phone_number: transactionData.phone,
          amount: transactionData.amount,
          status: 'success',
          reference: reference,
          description: transactionData.description,
        })

        await refreshProfile()
        goToResult(true, `₦${parseFloat(transactionData.amount).toLocaleString()} ${transactionData.network} airtime sent to ${transactionData.phone} successfully!`)
      } else {
        await supabase.from('transactions').insert({
          user_id: user.id,
          type: 'airtime',
          network: transactionData.network,
          phone_number: transactionData.phone,
          amount: transactionData.amount,
          status: 'failed',
          reference: reference,
          description: transactionData.description,
        })

        goToResult(false, smeResult.msg || 'Airtime purchase failed. Your wallet was not debited.')
      }
    } catch (error) {
      console.log('Airtime error:', error)
      goToResult(false, 'Network error. Your wallet was not debited. Please try again.')
    }
  }

  const processData = async (reference) => {
    try {
      const formattedPhone = formatPhone(transactionData.phone)

      const response = await fetch(EDGE_FUNCTION_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${SUPABASE_KEY}`,
        },
        body: JSON.stringify({
          type: 'data',
          phone: formattedPhone,
          plan_id: transactionData.plan?.smeplug_plan_id,
          network: transactionData.network,
        })
      })

      const smeResult = await response.json()
      console.log('SMEPlug data response:', smeResult)

      const isSuccess = smeResult.data?.current_status === 'success'

      if (isSuccess) {
        await supabase
          .from('profiles')
          .update({
            wallet_balance: parseFloat(profile.wallet_balance) - parseFloat(transactionData.amount)
          })
          .eq('id', user.id)

        await supabase.from('transactions').insert({
          user_id: user.id,
          type: 'data',
          network: transactionData.network,
          phone_number: transactionData.phone,
          amount: transactionData.amount,
          status: 'success',
          reference: reference,
          description: transactionData.description,
        })

        await refreshProfile()
        goToResult(true, `${transactionData.plan?.plan_name} data sent to ${transactionData.phone} successfully!`)
      } else {
        await supabase.from('transactions').insert({
          user_id: user.id,
          type: 'data',
          network: transactionData.network,
          phone_number: transactionData.phone,
          amount: transactionData.amount,
          status: 'failed',
          reference: reference,
          description: transactionData.description,
        })

        goToResult(false, smeResult.data?.msg || smeResult.msg || 'Data purchase failed. Your wallet was not debited.')
      }
    } catch (error) {
      console.log('Data error:', error)
      goToResult(false, 'Network error. Your wallet was not debited. Please try again.')
    }
  }

  const handleConfirmPin = async () => {
    const pinValue = pin.join('')
    if (pinValue.length < 4) {
      toast.error('Enter your 4-digit PIN')
      return
    }
    if (pinValue !== profile?.pin) {
      toast.error('Incorrect PIN')
      setPin(['', '', '', ''])
      document.getElementById('pin-0').focus()
      return
    }

    setLoading(true)
    const reference = `SIF-${Date.now()}-${user.id.slice(0, 8)}`

    if (transactionData.type === 'airtime') {
      await processAirtime(reference)
    }

    if (transactionData.type === 'data') {
      await processData(reference)
    }

    setLoading(false)
  }

  return (
    <div className="app-container">
      <div style={{ background: '#0d2246', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button
          onClick={() => navigate(-1)}
          style={{ background: 'transparent', border: 'none', color: '#7aa3cc', fontSize: '20px', cursor: 'pointer' }}>
          ←
        </button>
        <h2 style={{ color: '#ffffff', fontSize: '16px', fontWeight: '600' }}>
          {isSettingPin ? 'Set Your PIN' : 'Enter PIN'}
        </h2>
      </div>

      <div style={{ padding: '40px 20px' }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{ fontSize: '48px', marginBottom: '12px' }}>🔐</div>
          <h3 style={{ fontSize: '18px', fontWeight: '600', color: '#0d2246' }}>
            {isSettingPin ? 'Create a 4-digit PIN' : 'Confirm Transaction'}
          </h3>
          <p style={{ fontSize: '13px', color: '#5a7fa8', marginTop: '6px' }}>
            {isSettingPin
              ? 'This PIN will be required for all transactions'
              : `Authorise payment of ₦${parseFloat(transactionData?.amount || 0).toLocaleString()}`}
          </p>
        </div>

        {!isSettingPin && transactionData && (
          <div style={{ background: '#f0f5fb', borderRadius: '12px', padding: '14px', marginBottom: '30px', border: '1px solid #c5d5e8' }}>
            <p style={{ fontSize: '12px', color: '#5a7fa8', marginBottom: '6px', fontWeight: '600' }}>
              Transaction Details
            </p>
            <p style={{ fontSize: '13px', color: '#0d2246', fontWeight: '500' }}>
              {transactionData.description}
            </p>
            <p style={{ fontSize: '20px', fontWeight: '700', color: '#0d2246', marginTop: '6px' }}>
              ₦{parseFloat(transactionData.amount).toLocaleString()}
            </p>
          </div>
        )}

        {loading && (
          <div style={{ textAlign: 'center', marginBottom: '20px' }}>
            <p style={{ fontSize: '13px', color: '#5a7fa8' }}>⏳ Processing your transaction...</p>
            <p style={{ fontSize: '11px', color: '#5a7fa8', marginTop: '4px' }}>Please wait, do not close this page</p>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', marginBottom: '40px' }}>
          {pin.map((digit, index) => (
            <input
              key={index}
              id={`pin-${index}`}
              type="password"
              maxLength={1}
              value={digit}
              onChange={(e) => handlePinInput(e.target.value, index)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              style={{ width: '56px', height: '56px', textAlign: 'center', fontSize: '24px', fontWeight: '700', border: '2px solid', borderColor: digit ? '#0d2246' : '#c5d5e8', borderRadius: '12px', background: digit ? '#f0f5fb' : '#ffffff', outline: 'none', color: '#0d2246' }}
            />
          ))}
        </div>

        <button
          className="btn-primary"
          onClick={isSettingPin ? handleSetPin : handleConfirmPin}
          disabled={loading || pin.join('').length < 4}
        >
          {loading ? 'Processing...' : isSettingPin ? 'Set PIN' : 'Confirm Payment'}
        </button>

        {!isSettingPin && (
          <p style={{ textAlign: 'center', fontSize: '12px', color: '#5a7fa8', marginTop: '16px' }}>
            🔒 Your transaction is secured with your PIN
          </p>
        )}
      </div>
    </div>
  )
}

export default PinConfirmation