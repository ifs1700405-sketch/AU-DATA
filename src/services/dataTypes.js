import { Gift, Radio, Signal, Building2 } from 'lucide-react'

// The data types each network sells. The "id" is what is saved in data_plans.plan_type.
// 9mobile has no types, so it is not listed here.
export const DATA_TYPES = {
  MTN: [
    { id: 'SME', label: 'SME', icon: Signal, desc: 'Cheapest rates' },
    { id: 'Gifting', label: 'Gifting', icon: Gift, desc: 'MTN gifting' },
    { id: 'Data Share', label: 'Data Share', icon: Radio, desc: 'Share from SIM' },
  ],
  Airtel: [
    { id: 'SME', label: 'SME', icon: Signal, desc: 'Cheapest rates' },
    { id: 'Corporate Gifting', label: 'Corporate', icon: Building2, desc: 'Corporate gifting' },
    { id: 'Gifting', label: 'Gifting', icon: Gift, desc: 'Airtel gifting' },
  ],
  Glo: [
    { id: 'SME', label: 'SME', icon: Signal, desc: 'Cheapest rates' },
    { id: 'Corporate Gifting', label: 'Corporate', icon: Building2, desc: 'Corporate gifting' },
    { id: 'Gifting', label: 'Gifting', icon: Gift, desc: 'Glo gifting' },
  ],
}

export const typesFor = (network) => DATA_TYPES[network] || []