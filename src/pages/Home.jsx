import { Link } from 'react-router-dom'
import { Smartphone, Wifi, Wallet, ShieldCheck, Zap, Phone, MapPin, MessageCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

// Edit these lines to change what the home page shows
const BRAND = 'AU Data Sub'
const SUPPORT_PHONE = '09032368295'
const WHATSAPP = '2349032368295'
const ADDRESS = 'Goya Road, Funtua'

const SERVICES = [
  { icon: Smartphone, title: 'Airtime top-up', text: 'Recharge MTN, Airtel, Glo and 9mobile in seconds.' },
  { icon: Wifi, title: 'Data bundles', text: 'Affordable data plans delivered straight to any number.' },
  { icon: Wallet, title: 'Wallet funding', text: 'Fund your wallet by bank transfer and buy whenever you need.' },
  { icon: ShieldCheck, title: 'Secure and reliable', text: 'Every order is tracked, and failed orders are refunded to your wallet.' },
]

const STEPS = [
  { n: '1', title: 'Create an account', text: 'Register with your name, phone number and email.' },
  { n: '2', title: 'Fund your wallet', text: 'Send money to your account details shown in the app.' },
  { n: '3', title: 'Buy airtime or data', text: 'Pick a network and a plan, then confirm with your PIN.' },
]

const Home = () => {
  const { user } = useAuth()

  return (
    <div className="min-h-screen bg-white text-navy-900">
      {/* Top bar */}
      <header className="border-b border-navy-100">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-navy-900 text-[11px] font-extrabold tracking-widest text-white">
              {BRAND.split(' ').map((w) => w[0]).join('').slice(0, 3).toUpperCase()}
            </div>
            <span className="text-base font-extrabold tracking-tight">{BRAND}</span>
          </div>
          <nav className="flex items-center gap-2">
            {user ? (
              <Link to="/dashboard" className="rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white no-underline">Open dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="rounded-xl px-4 py-2 text-sm font-semibold text-navy-900 no-underline">Log in</Link>
                <Link to="/register" className="rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white no-underline">Register</Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-linear-to-b from-navy-900 to-navy-950 text-white">
        <div className="mx-auto max-w-5xl px-5 py-16 text-center sm:py-24">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-navy-100">
            <Zap size={13} /> Instant delivery
          </span>
          <h1 className="mx-auto mt-5 max-w-2xl text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Airtime and data, delivered instantly
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base text-navy-200">
            {BRAND} lets you top up airtime and buy cheap data bundles for all networks in Nigeria, any time of the day.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link to={user ? '/dashboard' : '/register'} className="w-full rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-navy-900 no-underline sm:w-auto">
              {user ? 'Go to dashboard' : 'Create a free account'}
            </Link>
            {!user && (
              <Link to="/login" className="w-full rounded-xl border border-white/30 px-6 py-3.5 text-sm font-semibold text-white no-underline sm:w-auto">
                Log in
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="mx-auto max-w-5xl px-5 py-14">
        <h2 className="text-center text-2xl font-extrabold tracking-tight">What we offer</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-navy-100 bg-white p-5 shadow-sm">
              <div className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-navy-50 text-navy-900">
                <Icon size={20} />
              </div>
              <h3 className="text-[15px] font-bold">{title}</h3>
              <p className="mt-1 text-sm text-navy-500">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-navy-50">
        <div className="mx-auto max-w-5xl px-5 py-14">
          <h2 className="text-center text-2xl font-extrabold tracking-tight">How it works</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.n} className="rounded-2xl bg-white p-5 shadow-sm">
                <div className="mb-3 grid h-9 w-9 place-items-center rounded-full bg-navy-900 text-sm font-bold text-white">{s.n}</div>
                <h3 className="text-[15px] font-bold">{s.title}</h3>
                <p className="mt-1 text-sm text-navy-500">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="mx-auto max-w-5xl px-5 py-14">
        <h2 className="text-center text-2xl font-extrabold tracking-tight">Contact us</h2>
        <p className="mx-auto mt-2 max-w-md text-center text-sm text-navy-500">Questions or a problem with an order? Our support team is ready to help.</p>
        <div className="mx-auto mt-8 grid max-w-3xl gap-4 sm:grid-cols-3">
          <a href={`tel:${SUPPORT_PHONE}`} className="rounded-2xl border border-navy-100 p-5 text-center no-underline shadow-sm">
            <div className="mx-auto mb-3 grid h-10 w-10 place-items-center rounded-xl bg-navy-50 text-navy-900"><Phone size={20} /></div>
            <p className="text-xs font-semibold uppercase tracking-wider text-navy-400">Support number</p>
            <p className="mt-1 text-base font-bold text-navy-900">{SUPPORT_PHONE}</p>
          </a>
          <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer" className="rounded-2xl border border-navy-100 p-5 text-center no-underline shadow-sm">
            <div className="mx-auto mb-3 grid h-10 w-10 place-items-center rounded-xl bg-navy-50 text-navy-900"><MessageCircle size={20} /></div>
            <p className="text-xs font-semibold uppercase tracking-wider text-navy-400">WhatsApp</p>
            <p className="mt-1 text-base font-bold text-navy-900">Chat with us</p>
          </a>
          <div className="rounded-2xl border border-navy-100 p-5 text-center shadow-sm">
            <div className="mx-auto mb-3 grid h-10 w-10 place-items-center rounded-xl bg-navy-50 text-navy-900"><MapPin size={20} /></div>
            <p className="text-xs font-semibold uppercase tracking-wider text-navy-400">Office address</p>
            <p className="mt-1 text-base font-bold text-navy-900">{ADDRESS}</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-navy-100 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-5 py-6 text-xs text-navy-500 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} {BRAND}. All rights reserved.</p>
          <p>Support: {SUPPORT_PHONE} &middot; {ADDRESS}</p>
        </div>
      </footer>
    </div>
  )
}

export default Home