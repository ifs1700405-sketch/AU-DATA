import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Tv, Check, BadgeCheck, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../services/supabase'
import { callApi } from '../services/api'
import { useSiteSettings } from '../services/siteSettings'
import { PageHeader, SectionLabel, SummaryRow, PrimaryButton, WalletStrip, Skeleton, money } from '../components/ui'

const PROVIDERS = [
  { id: 'DSTV', dot: 'bg-sky-500' },
  { id: 'GOTV', dot: 'bg-lime-500' },
  { id: 'StarTimes', dot: 'bg-orange-500' },
]

const CableTV = () => {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const { settings, ready } = useSiteSettings()
  const [provider, setProvider] = useState('')
  const [number, setNumber] = useState('')
  const [customer, setCustomer] = useState(null) // { name }
  const [verifying, setVerifying] = useState(false)
  const [plans, setPlans] = useState([])
  const [loadingPlans, setLoadingPlans] = useState(false)
  const [plan, setPlan] = useState(null)

  useEffect(() => {
    if (!provider) return
    const load = async () => {
      setLoadingPlans(true)
      setPlan(null)
      const { data } = await supabase
        .from('cable_plans').select('*').eq('provider', provider).eq('is_active', true).order('selling_price', { ascending: true })
      setPlans(data || [])
      setLoadingPlans(false)
    }
    load()
  }, [provider])

  const changeNumber = (v) => { setNumber(v.replace(/\D/g, '').slice(0, 15)); setCustomer(null) }

  const verify = async () => {
    if (!provider) { toast.error('Choose your decoder first'); return }
    if (number.length < 6) { toast.error('Enter your decoder number'); return }
    setVerifying(true)
    const res = await callApi('bill_validate', { service: 'cable', provider, number }).catch(() => null)
    setVerifying(false)
    if (res?.ok) { setCustomer({ name: res.name }); toast.success('Decoder verified') }
    else toast.error(res?.msg || 'Could not verify this number')
  }

  const handleBuy = () => {
    if (!provider) { toast.error('Choose your decoder'); return }
    if (!customer) { toast.error('Verify your decoder number first'); return }
    if (!plan) { toast.error('Choose a plan'); return }
    if (parseFloat(profile?.wallet_balance) < parseFloat(plan.selling_price)) { toast.error('Insufficient wallet balance'); return }
    navigate('/pin-confirmation', {
      state: {
        type: 'cable',
        plan,
        number,
        customer_name: customer.name,
        phone: profile?.phone || '',
        amount: plan.selling_price,
        description: `${provider} ${plan.plan_name} → ${number}`,
      },
    })
  }

  const enabled = settings.service_cable === 'true'

  return (
    <div className="mx-auto min-h-screen w-full max-w-[420px] bg-white pb-8">
      <PageHeader title="Cable TV" onBack={() => navigate('/dashboard')} />

      {ready && !enabled ? (
        <div className="px-6 pt-20 text-center">
          <span className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-navy-50 text-navy-700"><Tv size={30} /></span>
          <h2 className="text-lg font-extrabold text-navy-900">Coming soon</h2>
          <p className="mt-1.5 text-[13px] text-navy-500">Cable TV subscriptions will be available here very soon.</p>
        </div>
      ) : (
        <div className="px-4 pt-5">
          <WalletStrip balance={profile?.wallet_balance} />

          <SectionLabel>Choose decoder</SectionLabel>
          <div className="mb-5 grid grid-cols-3 gap-2">
            {PROVIDERS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => { setProvider(p.id); setCustomer(null) }}
                className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 px-1 py-3 text-[12px] font-bold transition active:scale-95 ${
                  provider === p.id ? 'border-navy-900 bg-navy-900 text-white' : 'border-navy-100 bg-white text-navy-600 hover:border-navy-200'
                }`}
              >
                <span className={`h-3 w-3 rounded-full ${p.dot}`} />
                {p.id}
              </button>
            ))}
          </div>

          <label htmlFor="iuc" className="mb-1.5 block text-[13px] font-medium text-navy-600">Smart card / IUC number</label>
          <div className="mb-3 flex gap-2">
            <input
              id="iuc"
              type="tel"
              inputMode="numeric"
              placeholder="Enter decoder number"
              value={number}
              onChange={(e) => changeNumber(e.target.value)}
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
                <p className="text-[11px] text-emerald-700">Account name</p>
                <p className="truncate text-sm font-bold text-emerald-900">{customer.name}</p>
              </div>
            </div>
          )}

          {provider && (
            <div className="mb-5">
              <SectionLabel>Choose plan</SectionLabel>
              {loadingPlans ? (
                <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
              ) : plans.length === 0 ? (
                <div className="rounded-2xl bg-navy-50 px-4 py-6 text-center text-[13px] text-navy-500">No {provider} plans available yet</div>
              ) : (
                <div className="space-y-2">
                  {plans.map((pl) => {
                    const active = plan?.id === pl.id
                    return (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => setPlan(pl)}
                        className={`flex w-full items-center justify-between rounded-2xl border-2 px-4 py-3.5 text-left transition active:scale-[0.99] ${
                          active ? 'border-navy-900 bg-navy-50' : 'border-navy-100 bg-white hover:border-navy-200'
                        }`}
                      >
                        <p className="text-sm font-bold text-navy-900">{pl.plan_name}</p>
                        <div className="flex items-center gap-2.5">
                          <p className="text-base font-bold text-navy-900">{money(pl.selling_price)}</p>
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

          {plan && customer && (
            <div className="mb-5 rounded-2xl border border-navy-100 bg-navy-50 px-4 py-3">
              <p className="mb-1 text-[12px] font-semibold uppercase tracking-wide text-navy-500">Order summary</p>
              <SummaryRow label="Decoder" value={provider} />
              <SummaryRow label="Number" value={number} />
              <SummaryRow label="Name" value={customer.name} />
              <SummaryRow label="Plan" value={plan.plan_name} />
              <div className="mt-1 border-t border-navy-100 pt-1"><SummaryRow label="You pay" value={money(plan.selling_price)} /></div>
            </div>
          )}

          <PrimaryButton onClick={handleBuy} disabled={!plan || !customer}>Continue to PIN</PrimaryButton>
        </div>
      )}
    </div>
  )
}

export default CableTV
