import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const Splash = () => {
  const navigate = useNavigate()
  const { user } = useAuth()

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate(user ? '/dashboard' : '/login')
    }, 3000)
    return () => clearTimeout(timer)
  }, [user, navigate])

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-linear-to-b from-navy-900 to-navy-950 text-white">
      <div className="mb-6 grid h-24 w-24 place-items-center rounded-3xl bg-white text-3xl font-extrabold tracking-widest text-navy-900 shadow-2xl shadow-black/30">
        A.U.
      </div>
      <h1 className="text-2xl font-extrabold tracking-tight">Smart Instant Flexible</h1>
      <p className="mt-2 text-sm tracking-widest text-navy-300">Airtime &amp; data, instantly</p>

      <div className="mt-14 flex gap-2">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-2 w-2 animate-pulse rounded-full bg-navy-300"
            style={{ animationDelay: `${i * 0.2}s` }}
          />
        ))}
      </div>

      <p className="absolute bottom-10 text-xs tracking-wider text-navy-400">Powered by A.U.Data</p>
    </div>
  )
}

export default Splash