import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://yxevjqjbiyrvteimrbrz.supabase.co'
const SUPABASE_ANON_KEY = 'sb_publishable_3nZT4s2nMhNJZ5a2aXh-YA_qL3d-hk9'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)