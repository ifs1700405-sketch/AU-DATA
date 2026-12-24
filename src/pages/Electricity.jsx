import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Zap, BadgeCheck, Loader2, ChevronDown } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { callApi } from '../services/api'
import { useSiteSettings } from '../services/siteSettings'
import { PageHeader, SectionLabel, SummaryRow, PrimaryButton, WalletStrip, money } from '../components/ui'

const DISCOS = ['Ikeja Electric', 'Eko Electric', 'Abuja Electric', 'Kano Electric', 'Enugu Electric', 'Port Harcourt Electric', 'Ibadan Electric', 'Kaduna Electric', 'Jos Electric', 'Yola Electric', 'Benin Electric']
const quickAmounts = [1000, 2000, 3000, 5000, 10000, 20000]

const Electricity = () => {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const { settings, ready } = useSiteSettings()
  const [disco, setDisco] = useState('')
  const [meterType, setMeterType] = useState('prepaid')
  const [number, setNumber] = useState('')
  const [amount, setAmount] = useState('')
  const [customer, setCustomer] = useState(null)
  const [verifying, setVerifying] = useState(false)

  const fee = parseFloat(settings.electricity_fee) || 0
  const min = parseFloat(settings.electricity_min) || 500
  const amt = parseFloat(amount) || 0
  const total = amt + fee

  const verify = async () => {
    if (!disco) { toast.error('Choose your electricity company'); return }
    if (number.length < 6) { toast.error('Enter your meter number'); return }
    setVerifying(true)
    const res = await callApi('bill_validate', { service: 'electricity', disco, number, meter_type: meterType }).catch(() => null)
    setVerifying(false)
    if (res?.ok) { setCustomer({ name: res.name }); toast.success('Meter verified') }
    else toast.error(res?.msg || 'Could not verify this meter')
  }

  const handleBuy = () => {
    if (!customer) { toast.error('Verify your meter number first'); return }
    if (amt < min) { toast.error(`Minimum amount is ${money(min)}`); return }
    if (parseFloat(profile?.wallet_balance) < total) { toast.error('Insufficient wallet balance'); return }
    navigate('/pin-confirmation', {
      state: {
        type: 'electricity',
        disco,
        meter_type: meterType,
        number,
        customer_name: customer.name,
        phone: profile?.phone || '',
        units_amount: amt,
        amount: total,
        description: `${disco} ${meterType} ${money(amt)} → ${number}`,
      },
    })
  }

  const enabled = settings.service_electricity === 'true'

  return (
    <div className="mx-auto min-h-screen w-full max-w-[420px] bg-white pb-8">
      <PageHeader title="Electricity" onBack={() => navigate('/dashboard')} />

      {ready && !enabled ? (
        <div className="px-6 pt-20 text-center">
          <span className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-navy-50 text-navy-700"><Zap size={30} /></span>
          <h2 className="text-lg font-extrabold text-navy-900">Coming soon</h2>
          <p className="mt-1.5 text-[13px] text-navy-500">Electricity bill payment will be available here very soon.</p>
        </div>
      ) : (
        <div className="px-4 pt-5">
          <WalletStrip balance={profile?.wallet_balance} />

          <label htmlFor="disco" className="mb-1.5 block text-[13px] font-medium text-navy-600">Electricity company</label>
          <div className="relative mb-5">
            <select
              id="disco"
              value={disco}
              onChange={(e) => { setDisco(e.target.value); setCustomer(null) }}
              className="w-full appearance-none rounded-xl border border-navy-200 bg-white px-4 py-3 text-sm text-navy-900 outline-none transition focus:border-navy-900 focus:ring-4 focus:ring-navy-900/10"
            >
              <option value="">Select company</option>
              {DISCOS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-navy-400" />
          </div>

          <SectionLabel>Meter type</SectionLabel>
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-2xl bg-navy-50 p-1">
            {['prepaid', 'postpaid'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => { setMeterType(t); setCustomer(null) }}
                className={`rounded-xl border-0 py-2.5 text-xs font-semibold capitalize transition ${meterType === t ? 'bg-navy-900 text-white shadow' : 'bg-transparent text-navy-600'}`}
              >
                {t}
              </button>
            ))}
          </div>

          <label htmlFor="meter" className="mb-1.5 block text-[13px] font-medium text-navy-600">Meter number</label>
          <div className="mb-3 flex gap-2">
            <input
              id="meter"
              type="tel"
              inputMode="numeric"
              placeholder="Enter meter number"
              value={number}
              onChange={(e) => { setNumber(e.target.value.replace(/\D/g, '').slice(0, 15)); setCustomer(null) }}
              className="min-w-0 flex-1 rounded-xl border border-navy-200 bg-white px-4 py-3 text-sm text-navy-900 outline-none transition placeholder:text-navy-300 focus:border-navy-900 focus:ring-4 focus:ring-navy-900/10"
            />
            <button
              type="button"
              onClick={verify}
              disabled={verifying}
              className="flex items-center gap-1.5 rounded-xl border-0 bg-navy-900 px-4 text-xs font-semibold text-white transition hover:bg-navy-800 active:scale-95 disabled:opacity-50"
            >
              {verifying ? <Loader2 size={14} className="animate-spin" /> : null} Verify
            </button>
          </div>

          {customer && (
            <div className="mb-5 flex items-center gap-2.5 rounded-2xl bg-emerald-50 px-4 py-3">
              <BadgeCheck size={20} className="shrink-0 text-emerald-600" />
              <div className="min-w-0">
                <p className="text-[11px] text-emerald-700">Meter name</p>
                <p className="truncate text-sm font-bold text-emerald-900">{customer.name}</p>
              </div>
            </div>
          )}

          <label htmlFor="amount" className="mb-1.5 block text-[13px] font-medium text-navy-600">Amount (₦)</label>
          <input
            id="amount"
            type="number"
            inputMode="numeric"
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="mb-3 w-full rounded-xl border border-navy-200 bg-white py-3.5 text-center text-2xl font-bold text-navy-900 outline-none transition placeholder:text-navy-200 focus:border-navy-900 focus:ring-4 focus:ring-navy-900/10"
          />
          <div className="mb-2 grid grid-cols-3 gap-2">
            {quickAmounts.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setAmount(String(a))}
                className={`rounded-xl border py-2.5 text-[13px] font-semibold transition active:scale-95 ${
                  amount === String(a) ? 'border-navy-900 bg-navy-900 text-white' : 'border-navy-100 bg-navy-50 text-navy-900'
                }`}
              >
                ₦{a.toLocaleString()}
              </button>
            ))}
          </div>
          <p className="mb-5 text-[11px] text-navy-500">Minimum {money(min)}{fee > 0 ? ` · service charge ${money(fee)}` : ''}</p>

          {customer && amt >= min && (
            <div className="mb-5 rounded-2xl border border-navy-100 bg-navy-50 px-4 py-3">
              <p className="mb-1 text-[12px] font-semibold uppercase tracking-wide text-navy-500">Order summary</p>
              <SummaryRow label="Company" value={disco} />
              <SummaryRow label="Meter" value={`${number} (${meterType})`} />
              <SummaryRow label="Name" value={customer.name} />
              <SummaryRow label="Amount" value={money(amt)} />
              {fee > 0 && <SummaryRow label="Service charge" value={money(fee)} />}
              <div className="mt-1 border-t border-navy-100 pt-1"><SummaryRow label="You pay" value={money(total)} /></div>
            </div>
          )}

          <PrimaryButton onClick={handleBuy} disabled={!customer || amt < min}>Continue to PIN</PrimaryButton>
        </div>
      )}
    </div>
  )
}

export default Electricity
