import { useNavigate, useLocation } from 'react-router-dom'
import { Home, Smartphone, Wifi, Headphones, User } from 'lucide-react'

const items = [
  { icon: Home, label: 'Home', path: '/dashboard' },
  { icon: Smartphone, label: 'Airtime', path: '/buy-airtime' },
  { icon: Wifi, label: 'Data', path: '/buy-data' },
  { icon: Headphones, label: 'Support', path: '/support' },
  { icon: User, label: 'Profile', path: '/profile' },
]

const BottomNav = () => {
  const navigate = useNavigate()
  const { pathname } = useLocation()

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-[420px] border-t border-navy-100 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <div className="flex justify-around py-2">
        {items.map(({ icon: Icon, label, path }) => {
          const active = pathname === path
          return (
            <button
              key={label}
              onClick={() => navigate(path)}
              className={`flex flex-col items-center gap-1 rounded-xl border-0 bg-transparent px-3 py-1 transition active:scale-95 ${active ? 'text-navy-900' : 'text-navy-400'}`}
            >
              <Icon size={20} strokeWidth={active ? 2.4 : 1.8} />
              <span className={`text-[10px] ${active ? 'font-bold' : 'font-medium'}`}>{label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}

export default BottomNav