import { useNavigate } from 'react-router-dom'
import { Banknote, MessageCircle, Smartphone, Send, ShieldCheck, Wallet, Info } from 'lucide-react'
import { PageHeader } from '../components/ui'
import BottomNav from '../components/BottomNav'
import { useSiteSettings, whatsappLink } from '../services/siteSettings'

const steps = [
  { icon: MessageCircle, title: 'Contact the admin', text: 'Tap the WhatsApp button below and tell us your network and how much airtime you want to convert.' },
  { icon: Smartphone, title: 'Get the number and rate', text: 'We reply with the number to send your airtime to, and the exact amount you will receive.' },
  { icon: Send, title: 'Send the airtime', text: 'Transfer the airtime to that number and send us a screenshot of the confirmation.' },
  { icon: Wallet, title: 'Receive your cash', text: 'Once we confirm the airtime, we pay you in cash to your bank account or your A.U. Data wallet.' },
]

const AirtimeToCash = () => {
  const navigate = useNavigate()
  const { settings } = useSiteSettings()
  const link = whatsappLink(settings.support_whatsapp, 'Hi AU Data Sub, I want to convert airtime to cash.')

  return (
    <div className="mx-auto min-h-screen w-full max-w-[420px] bg-white pb-36">
      <PageHeader title="Airtime to Cash" onBack={() => navigate('/dashboard')} />

      <div className="px-4 pt-5">
        <div className="mb-6 rounded-3xl bg-linear-to-br from-navy-900 to-navy-700 p-5 text-white shadow-lg shadow-navy-900/20">
          <span className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-white/15"><Banknote size={24} /></span>
          <h2 className="text-lg font-extrabold">Convert your extra airtime to cash</h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-navy-200">
            Got airtime you will not use? Send it to us and get paid in cash. It is done on WhatsApp with our admin, so you always know the rate before you send anything.
          </p>
        </div>

        {settings.a2c_rate_note && (
          <div className="mb-5 flex items-start gap-2.5 rounded-2xl bg-emerald-50 px-4 py-3.5 text-[13px] text-emerald-800">
            <Info size={16} className="mt-0.5 shrink-0" />
            <span className="whitespace-pre-line font-medium">{settings.a2c_rate_note}</span>
          </div>
        )}

        <h3 className="mb-3 text-sm font-bold text-navy-900">How it works</h3>
        <ol className="mb-6 space-y-3">
          {steps.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="flex gap-3.5 rounded-2xl border border-navy-100 bg-white p-4 shadow-sm">
              <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy-800">
                <Icon size={20} />
                <span className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-navy-900 text-[10px] font-bold text-white">{i + 1}</span>
              </span>
              <span>
                <span className="block text-[14px] font-bold text-navy-900">{title}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-navy-500">{text}</span>
              </span>
            </li>
          ))}
        </ol>

        <div className="rounded-2xl bg-amber-50 px-4 py-3.5 text-xs leading-relaxed text-amber-900">
          <p className="mb-1 flex items-center gap-1.5 text-[13px] font-bold"><ShieldCheck size={15} /> Stay safe</p>
          Never send airtime before the admin has given you the number and the rate on WhatsApp. Keep your screenshot until you are paid.
        </div>
      </div>

      <div className="fixed bottom-[68px] left-0 right-0 z-10 mx-auto w-full max-w-[420px] bg-linear-to-t from-white via-white to-white/0 px-4 pb-3 pt-6">
        <a
          href={link}
          target="_blank"
          rel="noreferrer"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-[15px] font-semibold text-white no-underline shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-700 active:scale-[0.99]"
        >
          <MessageCircle size={18} /> Contact admin on WhatsApp
        </a>
      </div>

      <BottomNav />
    </div>
  )
}

export default AirtimeToCash
