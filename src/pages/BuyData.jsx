import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Gift, Radio, Signal, Smartphone, Check, Loader2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../services/supabase'
import toast from 'react-hot-toast'
import { normalizePhone, isValidPhone } from '../utils/phone'
import {
  PageHeader, SectionLabel, NetworkPicker, SummaryRow, PrimaryButton, WalletStrip, Skeleton, money,
} from '../components/ui'

const mtnTypes = [
  { id: 'SME', label: 'SME', icon: Signal, desc: 'Cheapest rates' },
  { id: 'Gifting', label: 'Gifting', icon: Gift, desc: 'MTN gifting' },
  { id: 'Data Share', label: 'Data Share', icon: Radio, desc: 'Share from SIM' },
]

const BuyData = () => {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const [plans, setPlans] = useState([])
  const [loadingPlans, setLoadingPlans] = useState(false)
  const [form, setForm] = useState({ network: '', mtnType: '', phone: '', plan: null })

  useEffect(() => {
    if (form.network === 'MTN' && form.mtnType) {
      fetchPlans(form.network, form.mtnType)
    } else if (form.network && form.network !== 'MTN') {
      fetchPlans(form.network, null)
    }
  }, [form.network, form.mtnType])

  const fetchPlans = async (network, planType) => {
    setLoadingPlans(true)
    setForm((prev) => ({ ...prev, plan: null }))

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
      },
    })
  }

  const showPlans = (form.network && form.network !== 'MTN') || (form.network === 'MTN' && form.mtnType)

  return (
    <div className="mx-auto min-h-screen w-full max-w-[420px] bg-white pb-8">
      <PageHeader title="Buy Data" onBack={() => navigate('/dashboard')} />

      <div className="px-4 pt-5">
        <WalletStrip balance={profile?.wallet_balance} />

        <SectionLabel>Select network</SectionLabel>
        <div className="mb-5">
          <NetworkPicker value={form.network} onChange={handleNetworkSelect} />
        </div>

        {form.network === 'MTN' && (
          <div className="mb-5">
            <SectionLabel>Select data type</SectionLabel>
            <div className="grid grid-cols-3 gap-2">
              {mtnTypes.map((type) => {
                const active = form.mtnType === type.id
                const Icon = type.icon
                return (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setForm({ ...form, mtnType: type.id, plan: null })}
                    className={`flex flex-col items-center rounded-2xl border-2 px-1.5 py-3 text-center transition active:scale-95 ${
                      active ? 'border-navy-900 bg-navy-900 text-white' : 'border-navy-100 bg-white text-navy-900 hover:border-navy-200'
                    }`}
                  >
                    <Icon size={18} className="mb-1.5" />
                    <span className="text-[12px] font-bold">{type.label}</span>
                    <span className={`mt-0.5 text-[10px] ${active ? 'text-navy-200' : 'text-navy-400'}`}>{type.desc}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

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

        {showPlans && (
          <div className="mb-5">
            <SectionLabel>Select plan</SectionLabel>
            {loadingPlans ? (
              <div className="space-y-2">
                {[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : plans.length === 0 ? (
              <div className="rounded-2xl bg-navy-50 px-4 py-6 text-center text-[13px] text-navy-500">
                No plans available yet
              </div>
            ) : (
              <div className="space-y-2">
                {plans.map((plan) => {
                  const active = form.plan?.id === plan.id
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setForm({ ...form, plan })}
                      className={`flex w-full items-center justify-between rounded-2xl border-2 px-4 py-3.5 text-left transition active:scale-[0.99] ${
                        active ? 'border-navy-900 bg-navy-50' : 'border-navy-100 bg-white hover:border-navy-200'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-bold text-navy-900">{plan.plan_name}</p>
                        <p className="mt-0.5 text-[11px] text-navy-500">{[plan.validity, plan.data_size].filter(Boolean).join(' • ')}</p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <p className="text-base font-bold text-navy-900">{money(plan.selling_price)}</p>
                        <span className={`grid h-5 w-5 place-items-center rounded-full ${active ? 'bg-navy-900 text-white' : 'border border-navy-200'}`}>
                          {active && <Check size={13} strokeWidth={3} />}
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {form.plan && form.phone && (
          <div className="mb-5 rounded-2xl border border-navy-100 bg-navy-50 px-4 py-3">
            <p className="mb-1 text-[12px] font-semibold uppercase tracking-wide text-navy-500">Order summary</p>
            <SummaryRow label="Network" value={form.network} />
            <SummaryRow label="Type" value={form.mtnType || 'Standard'} />
            <SummaryRow label="Plan" value={form.plan.plan_name} />
            {form.plan.validity && <SummaryRow label="Validity" value={form.plan.validity} />}
            <SummaryRow label="Phone" value={form.phone} />
            <div className="mt-1 border-t border-navy-100 pt-1">
              <SummaryRow label="You pay" value={money(form.plan.selling_price)} />
            </div>
          </div>
        )}

        <PrimaryButton onClick={handleBuy} disabled={!form.plan || !form.phone}>
          Continue to PIN
        </PrimaryButton>
      </div>
    </div>
  )
}

export default BuyData