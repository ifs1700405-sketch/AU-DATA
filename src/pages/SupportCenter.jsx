import { useNavigate } from 'react-router-dom'
import { MessageCircle, Users, Mail, Headphones, ChevronRight } from 'lucide-react'
import { PageHeader } from '../components/ui'
import BottomNav from '../components/BottomNav'
import { useSiteSettings, whatsappLink } from '../services/siteSettings'

const SupportCenter = () => {
  const navigate = useNavigate()
  const { settings } = useSiteSettings()

  // Phone number, group link and email are edited in Admin → Settings → Contact & support
  const options = [
    {
      href: whatsappLink(settings.support_whatsapp, 'Hi SIF Support, I need help with...'),
      icon: MessageCircle,
      tone: 'bg-emerald-50 text-emerald-600',
      title: 'Direct WhatsApp chat',
      text: 'Chat directly with our support agent. We typically reply within minutes.',
      note: 'Usually replies instantly',
      noteTone: 'text-emerald-600',
    },
    settings.community_link && {
      href: settings.community_link,
      icon: Users,
      tone: 'bg-navy-50 text-navy-700',
      title: 'Join SIF community',
      text: 'Join our WhatsApp community for updates, tips and to connect with other SIF users.',
      note: 'Active community',
      noteTone: 'text-navy-500',
    },
    settings.support_email && {
      href: `mailto:${settings.support_email}`,
      icon: Mail,
      tone: 'bg-amber-50 text-amber-600',
      title: 'Email support',
      text: 'Send us an email and we will get back to you as soon as possible.',
      note: settings.support_email,
      noteTone: 'text-amber-700',
    },
  ].filter(Boolean)

  return (
    <div className="mx-auto min-h-screen w-full max-w-[420px] bg-white pb-28">
      <PageHeader title="Support center" onBack={() => navigate('/dashboard')} />

      <div className="px-4 pt-7">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-3 grid h-16 w-16 place-items-center rounded-2xl bg-navy-900 text-white shadow-lg shadow-navy-900/20">
            <Headphones size={28} />
          </div>
          <h2 className="text-xl font-extrabold tracking-tight text-navy-900">How can we help?</h2>
          <p className="mt-1.5 text-[13px] text-navy-500">Our support team is ready to assist you anytime</p>
        </div>

        <div className="space-y-3">
          {options.map(({ href, icon: Icon, tone, title, text, note, noteTone }) => (
            <a
              key={title}
              href={href}
              target={href.startsWith('http') ? '_blank' : undefined}
              rel="noreferrer"
              className="flex items-center gap-4 rounded-2xl border border-navy-100 bg-white p-4 no-underline shadow-sm transition active:scale-[0.99] hover:border-navy-200"
            >
              <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${tone}`}><Icon size={22} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold text-navy-900">{title}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-navy-500">{text}</span>
                <span className={`mt-1.5 block truncate text-[11px] font-semibold ${noteTone}`}>{note}</span>
              </span>
              <ChevronRight size={18} className="shrink-0 text-navy-300" />
            </a>
          ))}
        </div>

        <div className="mt-6 rounded-2xl bg-navy-50 px-4 py-4 text-center">
          <p className="mb-1 text-[13px] font-semibold text-navy-900">Support hours</p>
          <p className="text-xs text-navy-500">Monday - Saturday: 8AM - 10PM</p>
          <p className="text-xs text-navy-500">Sunday: 10AM - 6PM</p>
        </div>
      </div>

      <BottomNav />
    </div>
  )
}

export default SupportCenter
