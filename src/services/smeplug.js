import axios from 'axios'

const SMEPLUG_API_KEY = 'e3e7c50968e6bab59a132cfa07329db2d340d8d37e9a28fda51aa0e0ac41290a'
const SMEPLUG_SECRET = 'bee4f0efde1c4b346f29e85ab2e6bc54805db8f91938fa0e8c0ace5ffa0c2bb4'
const SMEPLUG_BASE_URL = 'https://smeplug.ng/api/v1'

const smePlugClient = axios.create({
  baseURL: SMEPLUG_BASE_URL,
  headers: {
    'Authorization': `Bearer ${SMEPLUG_API_KEY}`,
    'Content-Type': 'application/json',
  }
})

// Get available data plans from SMEPlug
export const getSMEPlugPlans = async (network) => {
  try {
    const response = await smePlugClient.get(`/data/plans/${network}`)
    return { success: true, data: response.data }
  } catch (error) {
    return { success: false, message: error.response?.data?.message || 'Failed to fetch plans' }
  }
}

// Share data to a phone number
export const shareData = async ({ phone, planId, network }) => {
  try {
    const response = await smePlugClient.post('/data/share', {
      phone: phone,
      plan_id: planId,
      network: network,
      secret: SMEPLUG_SECRET,
    })
    return { success: true, data: response.data }
  } catch (error) {
    return { success: false, message: error.response?.data?.message || 'Data sharing failed' }
  }
}

// Check SMEPlug wallet balance
export const getSMEPlugBalance = async () => {
  try {
    const response = await smePlugClient.get('/wallet/balance')
    return { success: true, balance: response.data.balance }
  } catch (error) {
    return { success: false, message: 'Could not fetch balance' }
  }
}

// Check transaction status
export const checkTransactionStatus = async (transactionId) => {
  try {
    const response = await smePlugClient.get(`/transaction/${transactionId}`)
    return { success: true, data: response.data }
  } catch (error) {
    return { success: false, message: 'Could not check status' }
  }
}