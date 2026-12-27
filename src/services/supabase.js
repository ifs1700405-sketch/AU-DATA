import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://jsbeuqdwmokmcxywdjzn.supabase.co'
const SUPABASE_ANON_KEY = 'sb_publishable_-p_QuzoREDoeZTbtr_TG5g_K1v1OEVj'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)