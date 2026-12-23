import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../services/supabase'
import toast from 'react-hot-toast'

import { toInternational } from '../utils/phone'
import { Lock, ShieldCheck, Loader2 } from 'lucide-react'
import { PageHeader, PrimaryButton, money } from '../components/ui'

const formatPhone = (phone) => toInternational(phone)

const SIF_API = 'https://yxevjqjbiyrvteimrbrz.supabase.co/functions/v1/sif-api'
const SUPABASE_KEY = 'sb_publishable_3nZT4s2nMhNJZ5a2aXh-YA_qL3d-hk9'

const callAPI = async (action, data) => {
  const { data: { session } } = await supabase.auth.getSession()
  const response = await fetch(SIF_API, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session?.access_token}`,
    },
    body: JSON.stringify({ action, data })
  })
  return response.json()
}

const PinConfirmation = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, profile, refreshProfile } = useAuth()
  const [pin, setPin] = useState(['', '', '', ''])
  const [loading, setLoading] = useState(false)
  const [isSettingPin, setIsSettingPin] = useState(!profile?.pin)
  const [transactionReference] = useState(`SIF-${Date.now()}-${user.id.slice(0, 8)}`)
  const [isProcessing, setIsProcessing] = useState(false)

  const transactionData = location.state

  const handlePinInput = (value, index) => {
    if( value && !/^\d$/.test(value)) return
    const newPin = [...pin]
    newPin[index] = value
    setPin(newPin)

    
    if (value && index < 3) {
      document.getElementById(`pin-${index + 1}`).focus()
    }
    //Auto submit when all 4 digits are entered
    if (value && index === 3){
      const fullPin = [...newPin].join('')
      if(fullPin.length===4){
        setTimeout(() =>{
          if (isSettingPin) {
            handleSetPinAuto(fullPin)
          } else{
            handleConfirmPinAuto(fullPin)
          }
        }, 150)
      }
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
  const handleSetPinAuto = async (pinValue) => {
    if (pinValue.length < 4) return
    setLoading(true)
    const { error } = await supabase
      .from('profiles')
      .update({ pin: pinValue })
      .eq('id', user.id)

    if (error) {
      toast.error('Could not set PIN')
      setPin(['', '', '', ''])
      document.getElementById('pin-0').focus()
      setLoading(false)
      return
    }

    toast.success('PIN set successfully!')
    await refreshProfile()
    setIsSettingPin(false)
    setPin(['', '', '', ''])
    setLoading(false)
  }
  const handleConfirmPinAuto = async (pinValue) => {
    if (pinValue.length < 4) return

    // Prevent double processing
    if (isProcessing) {
      console.log('Already processing - ignoring duplicate call')
      return
    }

    if (pinValue !== profile?.pin) {
      toast.error('Incorrect PIN')
      setPin(['', '', '', ''])
      document.getElementById('pin-0').focus()
      return
    }

    setIsProcessing(true)
    setLoading(true)

    if (transactionData.type === 'airtime') await processAirtime(transactionReference)
    if (transactionData.type === 'data') await processData(transactionReference)

    setLoading(false)
  }

  const handleConfirmPin = async () => {
    const pinValue = pin.join('')
    if (pinValue.length < 4) {
      toast.error('Enter your 4-digit PIN')
      return
    }
    await handleConfirmPinAuto(pinValue)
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
      // Check if this reference already exists (duplicate prevention)
      const { data: existingTxn } = await supabase
        .from('transactions')
        .select('id, status')
        .eq('reference', reference)
        .maybeSingle()

      if (existingTxn) {
        console.log('Duplicate transaction detected - skipping:', reference)
        if (existingTxn.status === 'success') {
          goToResult(true, `₦${parseFloat(transactionData.amount).toLocaleString()} ${transactionData.network} airtime already sent to ${transactionData.phone} successfully!`)
        } else {
          goToResult(false, 'This transaction was already processed.')
        }
        return
      }

      const result = await callAPI('buy_airtime', {
        phone: formatPhone(transactionData.phone),
        network: transactionData.network,
        amount: parseFloat(transactionData.amount),
        reference,
      })

      console.log('Airtime result:', result)
      const isSuccess = result.status === true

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
          cost_price: parseFloat(transactionData.amount) * 0.98, // Airtime typically has 2% margin
          status: 'success',
          reference,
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
          reference,
          description: transactionData.description,
        })
        goToResult(false, result.msg || 'Airtime purchase failed. Your wallet was not debited.')
      }
    } catch (error) {
      console.log('Airtime error:', error)
      goToResult(false, 'Network error. Your wallet was not debited.')
    }
  }

  /*old process data
  const processData = async (reference) => {
    try {
      // Check if this reference already exists (duplicate prevention)
      const { data: existingTxn } = await supabase
        .from('transactions')
        .select('id, status')
        .eq('reference', reference)
        .maybeSingle()

      if (existingTxn) {
        console.log('Duplicate transaction detected - skipping:', reference)
        if (existingTxn.status === 'success') {
          goToResult(true, `${transactionData.plan?.plan_name} data already sent to ${transactionData.phone} successfully!`)
        } else {
          goToResult(false, 'This transaction was already processed.')
        }
        return
      }

      const result = await callAPI('buy_data', {
        phone: formatPhone(transactionData.phone),
        network: transactionData.network,
        plan_db_id: transactionData.plan?.id,
        plan_type: transactionData.plan?.plan_type || 'Standard',
        reference,
      })

      console.log('Data result:', result)
      const isSuccess =
        result.data?.current_status === 'success' ||
        result.status === 'success' ||
        result.data?.status === 'success' ||
        result.data?.Status?.toLowerCase() === 'successful' ||
        result.Status?.toLowerCase() === 'successful' ||
        result.status === true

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
          cost_price: transactionData.plan?.cost_price || 0,
          status: 'success',
          reference,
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
          reference,
          description: transactionData.description,
        })
        goToResult(false, result.data?.msg || result.msg || 'Data purchase failed. Your wallet was not debited.')
      }
    } catch (error) {
      console.log('Data error:', error)
      goToResult(false, 'Network error. Your wallet was not debited.')
    }
  }

  //NewProcess Dara*/
  const processData = async (reference) => {
    try {
      // Check delivery mode first
      const { data: modeSetting } = await supabase
        .from('app_settings')
        .select('value')
        .eq('key', 'data_delivery_mode')
        .single()

      const isManualMode = modeSetting?.value === 'manual'

      if (isManualMode) {
        // MANUAL MODE — deduct wallet, record as pending, admin handles delivery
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
          cost_price: transactionData.plan?.cost_price || 0,
          status: 'pending',
          reference,
          description: transactionData.description,
        })

        await refreshProfile()
        goToResult(true, `Your data order has been received! ✅ Data will be shared to ${transactionData.phone} shortly. If not received within 10 minutes, please contact support.`)
        return
      }

      // AUTOMATIC MODE — Check for duplicate first
      const { data: existingTxn } = await supabase
        .from('transactions')
        .select('id, status')
        .eq('reference', reference)
        .maybeSingle()

      if (existingTxn) {
        console.log('Duplicate detected:', reference)
        if (existingTxn.status === 'success') {
          goToResult(true, `${transactionData.plan?.plan_name} data already sent to ${transactionData.phone} successfully!`)
        } else if (existingTxn.status === 'pending') {
          goToResult(true, `Your data order is still being processed. Please wait a few minutes.`)
        } else {
          goToResult(false, 'This transaction was already processed.')
        }
        return
      }

      // Call data provider using the selected database plan
      const result = await callAPI('buy_data', {
        phone: formatPhone(transactionData.phone),
        network: transactionData.network,
        plan_db_id: transactionData.plan?.id,
        reference,
      })

      console.log('Data result:', result)

      // Read the vendor's real delivery state first. Some vendors reply
      // status:true even when the order is only queued, so "true" alone
      // must not be treated as delivered.
      const deliveryState = String(result.data?.current_status || '').toLowerCase()

      const isProcessing = ['processing', 'queued', 'pending'].includes(deliveryState)
      const isFailed = ['failed', 'fail', 'error', 'refunded'].includes(deliveryState)

      const isSuccess = !isProcessing && !isFailed && (
        deliveryState === 'success' ||
        result.status === 'success' ||
        result.status === true
      )

      if (isSuccess) {
        // INSTANT SUCCESS — deduct and record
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
          cost_price: transactionData.plan?.cost_price || 0,
          status: 'success',
          reference,
          description: transactionData.description,
        })

        await refreshProfile()
        goToResult(true, `${transactionData.plan?.plan_name} data sent to ${transactionData.phone} successfully!`)

      } else if (isProcessing) {
        // PROCESSING/QUEUED — deduct wallet, record as pending, webhook will update later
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
          cost_price: transactionData.plan?.cost_price || 0,
          status: 'pending',
          reference,
          description: transactionData.description,
        })

        await refreshProfile()
        goToResult(true, `Your ${transactionData.plan?.plan_name} data order is being processed for ${transactionData.phone}. You will receive it shortly! ⏳`)

      } else {
        // FAILED — don't deduct wallet
        await supabase.from('transactions').insert({
          user_id: user.id,
          type: 'data',
          network: transactionData.network,
          phone_number: transactionData.phone,
          amount: transactionData.amount,
          cost_price: transactionData.plan?.cost_price || 0,
          status: 'failed',
          reference,
          description: transactionData.description,
        })

        goToResult(false, result.data?.msg || result.msg || 'Data purchase failed. Your wallet was not debited.')
      }

    } catch (error) {
      console.log('Data error:', error)
      goToResult(false, 'Network error. Your wallet was not debited.')
    }
  }
  

  const filled = pin.join('').length

  return (
    <div className="mx-auto min-h-screen w-full max-w-[420px] bg-white">
      <PageHeader title={isSettingPin ? 'Set your PIN' : 'Enter PIN'} onBack={() => navigate(-1)} />

      <div className="px-5 pb-10 pt-10">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-navy-50 text-navy-900">
            <Lock size={28} />
          </div>
          <h2 className="text-xl font-extrabold tracking-tight text-navy-900">
            {isSettingPin ? 'Create a 4-digit PIN' : 'Confirm transaction'}
          </h2>
          <p className="mt-1.5 text-[13px] text-navy-500">
            {isSettingPin
              ? 'This PIN will be required for all transactions'
              : `Authorise payment of ${money(transactionData?.amount)}`}
          </p>
        </div>

        {!isSettingPin && transactionData && (
          <div className="mb-8 rounded-2xl border border-navy-100 bg-navy-50 px-4 py-3.5">
            <p className="text-[12px] font-semibold uppercase tracking-wide text-navy-500">Transaction details</p>
            <p className="mt-1.5 text-[13px] font-medium text-navy-900">{transactionData.description}</p>
            <p className="mt-1 text-2xl font-extrabold text-navy-900">{money(transactionData.amount)}</p>
          </div>
        )}

        {loading && (
          <div className="mb-5 flex flex-col items-center text-center">
            <Loader2 size={22} className="mb-2 animate-spin text-navy-700" />
            <p className="text-[13px] font-medium text-navy-700">Processing your transaction...</p>
            <p className="mt-0.5 text-[11px] text-navy-400">Please wait, do not close this page</p>
          </div>
        )}

        <div className="mb-8 flex justify-center gap-3">
          {pin.map((digit, index) => (
            <input
              key={index}
              id={`pin-${index}`}
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={1}
              value={digit}
              onChange={(e) => handlePinInput(e.target.value, index)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              disabled={isProcessing}
              className={`h-14 w-14 rounded-2xl border-2 text-center text-2xl font-bold text-navy-900 outline-none transition focus:border-navy-900 focus:ring-4 focus:ring-navy-900/10 disabled:opacity-60 ${
                digit ? 'border-navy-900 bg-navy-50' : 'border-navy-200 bg-white'
              }`}
            />
          ))}
        </div>

        <PrimaryButton
          loading={loading}
          disabled={filled < 4}
          onClick={isSettingPin ? () => handleSetPinAuto(pin.join('')) : () => handleConfirmPinAuto(pin.join(''))}
        >
          {isSettingPin ? 'Set PIN' : 'Confirm payment'}
        </PrimaryButton>

        {!isSettingPin && (
          <p className="mt-4 flex items-center justify-center gap-1.5 text-[12px] text-navy-400">
            <ShieldCheck size={14} /> Your transaction is secured with your PIN
          </p>
        )}
      </div>
    </div>
  )
}

export default PinConfirmation