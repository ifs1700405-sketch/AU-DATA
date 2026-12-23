import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import { Smartphone } from 'lucide-react'
import { normalizePhone, isValidPhone } from '../utils/phone'
import {
  PageHeader, SectionLabel, NetworkPicker, SummaryRow, PrimaryButton, WalletStrip, money,
} from '../components/ui'

const quickAmounts = [50, 100, 200, 500, 1000, 2000]

const BuyAirtime = () => {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const [form, setForm] = useState({ network: '', phone: '', amount: '' })

  const handleBuy = () => {
    if (!form.network) { toast.error('Please select a network'); return }
    if (!isValidPhone(form.phone)) { toast.error('Enter a valid phone number'); return }
    if (!form.amount || parseFloat(form.amount) < 50) { toast.error('Minimum airtime is ₦50'); return }
    if (parseFloat(profile?.wallet_balance) < parseFloat(form.amount)) {
      toast.error('Insufficient wallet balance'); return
    }

    navigate('/pin-confirmation', {
      state: {
        type: 'airtime',
        network: form.network,
        phone: form.phone,
        amount: parseFloat(form.amount),
        description: `${form.network} ₦${form.amount} Airtime → ${form.phone}`,
      },
    })
  }

  return (
    <div className="mx-auto min-h-screen w-full max-w-[420px] bg-white pb-8">
      <PageHeader title="Buy Airtime" onBack={() => navigate('/dashboard')} />

      <div className="px-4 pt-5">
        <WalletStrip balance={profile?.wallet_balance} />

        <SectionLabel>Select network</SectionLabel>
        <div className="mb-5">
          <NetworkPicker value={form.network} onChange={(id) => setForm({ ...form, network: id })} />
        </div>

        <div className="mb-5">
          <label htmlFor="phone" className="mb-1.5 block text-[13px] font-medium text-navy-600">Phone number</label>
          <div className="relative">
            <Smartphone size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-400" />
            <input
              id="phone"
              type="tel"
              inputMode="tel"
              placeholder="08012345678"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: normalizePhone(e.target.value) })}
              className="w-full rounded-xl border border-navy-200 bg-white py-3 pl-10 pr-4 text-sm text-navy-900 outline-none transition placeholder:text-navy-300 focus:border-navy-900 focus:ring-4 focus:ring-navy-900/10"
            />
          </div>
        </div>

        <div className="mb-3">
          <label htmlFor="amount" className="mb-1.5 block text-[13px] font-medium text-navy-600">Amount (₦)</label>
          <input
            id="amount"
            type="number"
            inputMode="numeric"
            placeholder="0"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            className="w-full rounded-xl border border-navy-200 bg-white py-3.5 text-center text-2xl font-bold text-navy-900 outline-none transition placeholder:text-navy-200 focus:border-navy-900 focus:ring-4 focus:ring-navy-900/10"
          />
        </div>

        <div className="mb-6 grid grid-cols-3 gap-2">
          {quickAmounts.map((amt) => {
            const active = form.amount === amt.toString()
            return (
              <button
                key={amt}
                type="button"
                onClick={() => setForm({ ...form, amount: amt.toString() })}
                className={`rounded-xl border py-2.5 text-[13px] font-semibold transition active:scale-95 ${
                  active ? 'border-navy-900 bg-navy-900 text-white' : 'border-navy-100 bg-navy-50 text-navy-900 hover:border-navy-200'
                }`}
              >
                ₦{amt.toLocaleString()}
              </button>
            )
          })}
        </div>

        {form.network && form.phone && form.amount && (
          <div className="mb-5 rounded-2xl border border-navy-100 bg-navy-50 px-4 py-3">
            <p className="mb-1 text-[12px] font-semibold uppercase tracking-wide text-navy-500">Order summary</p>
            <SummaryRow label="Network" value={form.network} />
            <SummaryRow label="Phone" value={form.phone} />
            <div className="mt-1 border-t border-navy-100 pt-1">
              <SummaryRow label="You pay" value={money(form.amount)} />
            </div>
          </div>
        )}

        <PrimaryButton onClick={handleBuy}>Continue to PIN</PrimaryButton>
      </div>
    </div>
  )
}

export default BuyAirtime