import { useNavigate } from 'react-router-dom'
import { LogOut, Mail, Phone, History, LifeBuoy, ChevronRight, Code2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { PageHeader } from '../components/ui'
import BottomNav from '../components/BottomNav'

const Profile = () => {
  const navigate = useNavigate()
  const { profile, user, logout } = useAuth()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const links = [
    { icon: History, label: 'Transaction history', path: '/transactions' },
    { icon: Code2, label: 'Developer API', path: '/developer-api' },
  ]

  return (
    <div className="mx-auto min-h-screen w-full max-w-[420px] bg-white pb-28">
      <PageHeader title="My profile" onBack={() => navigate('/dashboard')} />

      <div className="px-4 pt-5">
        <div className="mb-5 rounded-3xl bg-linear-to-br from-navy-900 to-navy-700 p-6 text-center text-white shadow-lg shadow-navy-900/20">
          <div className="mx-auto mb-3 grid h-16 w-16 place-items-center rounded-full bg-white/15 text-2xl font-bold">
            {profile?.full_name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <h2 className="text-lg font-bold">{profile?.full_name}</h2>
          <div className="mt-2 space-y-1 text-[13px] text-navy-200">
            <p className="flex items-center justify-center gap-1.5"><Mail size={13} /> {user?.email}</p>
            {profile?.phone && <p className="flex items-center justify-center gap-1.5"><Phone size={13} /> {profile.phone}</p>}
          </div>
          <div className="mt-5 rounded-2xl bg-white/10 px-4 py-3">
            <p className="text-[11px] text-navy-200">Wallet balance</p>
            <p className="text-2xl font-extrabold">
              ₦{parseFloat(profile?.wallet_balance || 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
            </p>
          </div>
        </div>

        <div className="mb-4 overflow-hidden rounded-2xl border border-navy-100">
          {links.map(({ icon: Icon, label, path }, i) => (
            <button
              key={path}
              type="button"
              onClick={() => navigate(path)}
              className={`flex w-full items-center gap-3 border-0 bg-white px-4 py-3.5 text-left transition hover:bg-navy-50 ${i > 0 ? 'border-t border-navy-100' : ''}`}
            >
              <span className="grid h-9 w-9 place-items-center rounded-full bg-navy-50 text-navy-700"><Icon size={17} /></span>
              <span className="flex-1 text-sm font-semibold text-navy-900">{label}</span>
              <ChevronRight size={16} className="text-navy-300" />
            </button>
          ))}
        </div>

        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 py-3.5 text-[15px] font-semibold text-red-600 transition hover:bg-red-100"
        >
          <LogOut size={17} /> Log out
        </button>
      </div>

      <BottomNav />
    </div>
  )
}

export default Profile