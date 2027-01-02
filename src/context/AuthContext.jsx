import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../services/supabase'
import { PageLoader } from '../components/ui'

const AuthContext = createContext({})

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check if user is already logged in
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      if (session?.user) fetchProfile(session.user.id)
      setLoading(false)
    })

    // Listen for login/logout changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null)
        if (session?.user) fetchProfile(session.user.id)
        setLoading(false)
      }
    )

    return () => subscription.unsubscribe()
  }, [])

  const fetchProfile = async (userId) => {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()
    setProfile(data)
  }

  const refreshProfile = async () => {
    if (user) fetchProfile(user.id)
  }

  const logout = async () => {
    await supabase.auth.signOut()
    setUser(null)
    setProfile(null)
  }

  return (
    <AuthContext.Provider value={{
      user,
      profile,
      loading,
      logout,
      refreshProfile
    }}>
      {loading ? <PageLoader /> : profile && profile.is_active === false ? (
        <div className="mx-auto flex min-h-screen w-full max-w-[420px] flex-col items-center justify-center px-6 text-center">
          <h1 className="mb-2 text-xl font-bold text-navy-900">Account deactivated</h1>
          <p className="mb-6 text-sm text-navy-500">Your account has been switched off. Please contact support to have it activated again.</p>
          <button type="button" onClick={logout} className="btn-primary w-full">Log out</button>
        </div>
      ) : children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)