import { useState } from 'react'
import { Copy, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../services/supabase'

const AspfiyAccount = () => {
  const { profile, refreshProfile } = useAuth()
  const [loading, setLoading] = useState(false)

  const create = async () => {
    setLoading(true)
    const { data, error } = await supabase.functions.invoke('aspfiy-account')
    if (error || !data?.ok) toast.error(data?.msg || 'Could not create the account')
    else await refreshProfile()
    setLoading(false)
  }

  if (!profile) return null

  if (!profile.aspfiy_account_number) {
    return (
      <button type="button" onClick={create} disabled={loading}
        className="mb-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-navy-200 bg-white py-3 text-xs font-semibold text-navy-900 disabled:opacity-50">
        {loading && <Loader2 size={14} className="animate-spin" />} Get a second account number
      </button>
    )
  }

  return (
    <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-navy-100 bg-navy-50 px-4 py-3 text-navy-900">
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-navy-500">Your {profile.aspfiy_bank_name} account</p>
        <p className="text-lg font-bold tracking-wider">{profile.aspfiy_account_number}</p>
        <p className="truncate text-[11px] text-navy-500">{profile.aspfiy_account_name}</p>
      </div>
      <button type="button"
        onClick={() => { navigator.clipboard.writeText(profile.aspfiy_account_number); toast.success('Account number copied!') }}
        className="flex shrink-0 items-center gap-1.5 rounded-xl border-0 bg-navy-900 px-3 py-2 text-[11px] font-semibold text-white">
        <Copy size={13} /> Copy
      </button>
    </div>
  )
}

export default AspfiyAccount
