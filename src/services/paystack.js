const PAYSTACK_EDGE_URL = 'https://yxevjqjbiyrvteimrbrz.supabase.co/functions/v1/hyper-processor'
const SUPABASE_KEY = 'sb_publishable_3nZT4s2nMhNJZ5a2aXh-YA_qL3d-hk9'

const callPaystack = async (action, data) => {
  const response = await fetch(PAYSTACK_EDGE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${SUPABASE_KEY}`,
    },
    body: JSON.stringify({ action, data })
  })
  return response.json()
}

export const createPaystackCustomer = (data) => callPaystack('create_customer', data)
export const assignDedicatedAccount = (data) => callPaystack('assign_dva', data)
export const getDedicatedAccount = (data) => callPaystack('get_dva', data)