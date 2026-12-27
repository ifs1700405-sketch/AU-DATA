import { supabase } from './supabase'

const SIF_API = 'https://jsbeuqdwmokmcxywdjzn.supabase.co/functions/v1/sif-api'

// Calls the SIF server function as the logged-in user
export const callApi = async (action, data) => {
  const { data: { session } } = await supabase.auth.getSession()
  const res = await fetch(SIF_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
    body: JSON.stringify({ action, data }),
  })
  return res.json()
}
