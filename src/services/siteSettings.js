import { useEffect, useState } from 'react'
import { supabase } from './supabase'

// Used until the settings load, or if the table is not there yet
export const DEFAULT_SETTINGS = {
  support_whatsapp: '',
  community_link: '',
  support_email: '',
  a2c_rate_note: '',
  manual_bank_name: 'PALMPAY',
  manual_account_name: 'Sani Ibrahim Funtua',
  manual_account_number: '8169992202',
  service_cable: 'false',
  service_electricity: 'false',
  electricity_fee: '0',
  electricity_min: '500',
}

let cache = null
let inflight = null

export const loadSettings = async (force = false) => {
  if (cache && !force) return cache
  if (inflight && !force) return inflight
  inflight = (async () => {
    try {
      const { data, error } = await supabase.from('site_settings').select('key, value')
      if (error) throw error
      const merged = { ...DEFAULT_SETTINGS }
      ;(data || []).forEach((r) => { if (r.value !== null && r.value !== undefined) merged[r.key] = r.value })
      cache = merged
    } catch {
      cache = { ...DEFAULT_SETTINGS }
    }
    inflight = null
    return cache
  })()
  return inflight
}

export const useSiteSettings = () => {
  const [settings, setSettings] = useState(cache || DEFAULT_SETTINGS)
  const [ready, setReady] = useState(!!cache)
  useEffect(() => {
    let live = true
    loadSettings().then((s) => { if (live) { setSettings(s); setReady(true) } })
    return () => { live = false }
  }, [])
  return { settings, ready }
}

export const whatsappLink = (number, text) =>
  `https://wa.me/${String(number || '').replace(/[^\d]/g, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`
