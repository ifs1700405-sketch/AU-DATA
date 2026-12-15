import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../services/supabase'
import toast from 'react-hot-toast'

const statusStyles = {
  success: { background: '#e6f5ee', color: '#1a7f4b', label: 'Successful', icon: '✅' },
  pending: { background: '#fff5e0', color: '#b07c00', label: 'Pending', icon: '⏳' },
  failed: { background: '#fdecea', color: '#c0392b', label: 'Failed', icon: '❌' },
}

const typeLabels = {
  airtime: 'Airtime',
  data: 'Data',
  wallet_funding: 'Wallet Funding',
}

const TransactionDetails = () => {
  const navigate = useNavigate()
  const { id } = useParams()
  const { user } = useAuth()
  const [txn, setTxn] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchTxn = async () => {
      const { data } = await supabase
        .from('transactions')
        .select('*')
        .eq('id', id)
        .eq('user_id', user.id) // users can only open their own transactions
        .maybeSingle()
      setTxn(data)
      setLoading(false)
    }
    fetchTxn()
  }, [id])

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success('Copied!')
    } catch {
      toast.error('Could not copy')
    }
  }

  const st = statusStyles[txn?.status] || statusStyles.pending
  const isFunding = txn?.type === 'wallet_funding'

  const rows = txn ? [
    { label: 'Type', value: typeLabels[txn.type] || txn.type },
    txn.network && { label: 'Network', value: txn.network },
    txn.phone_number && { label: 'Phone Number', value: txn.phone_number },
    { label: 'Description', value: txn.description },
    {
      label: 'Date & Time',
      value: new Date(txn.created_at).toLocaleString('en-NG', {
        day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
      }),
    },
    { label: 'Reference', value: txn.reference, copyable: true },
  ].filter(Boolean) : []

  return (
    <div className="app-container">
      <div style={{ background: '#0d2246', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate(-1)} style={{ background: 'transparent', border: 'none', color: '#7aa3cc', fontSize: '20px', cursor: 'pointer' }}>←</button>
        <h2 style={{ color: '#ffffff', fontSize: '16px', fontWeight: '600' }}>Transaction Details</h2>
      </div>

      <div style={{ padding: '20px 16px' }}>
        {loading ? (
          <p style={{ textAlign: 'center', color: '#5a7fa8', fontSize: '13px', padding: '40px 0' }}>Loading...</p>
        ) : !txn ? (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <p style={{ color: '#5a7fa8', fontSize: '14px', marginBottom: '16px' }}>Transaction not found</p>
            <button className="btn-primary" onClick={() => navigate('/transactions')}>Back to History</button>
          </div>
        ) : (
          <>
            {/* Amount + status */}
            <div style={{ textAlign: 'center', marginBottom: '24px' }}>
              <div style={{ fontSize: '40px', marginBottom: '8px' }}>{st.icon}</div>
              <p style={{ fontSize: '28px', fontWeight: '700', color: '#0d2246' }}>
                {isFunding ? '+' : '-'}₦{parseFloat(txn.amount).toLocaleString()}
              </p>
              <span style={{ display: 'inline-block', marginTop: '8px', fontSize: '12px', padding: '4px 14px', borderRadius: '20px', fontWeight: '600', background: st.background, color: st.color }}>
                {st.label}
              </span>
              {txn.status === 'pending' && (
                <p style={{ fontSize: '12px', color: '#5a7fa8', marginTop: '10px' }}>
                  This order is still being processed. If it takes more than 10 minutes, contact support.
                </p>
              )}
              {txn.status === 'failed' && (
                <p style={{ fontSize: '12px', color: '#5a7fa8', marginTop: '10px' }}>
                  This transaction did not go through.
                </p>
              )}
            </div>

            {/* Details */}
            <div style={{ background: '#f0f5fb', borderRadius: '12px', padding: '6px 16px', border: '1px solid #c5d5e8', marginBottom: '20px' }}>
              {rows.map((row, i) => (
                <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', padding: '12px 0', borderBottom: i < rows.length - 1 ? '1px solid #dfe9f5' : 'none' }}>
                  <span style={{ fontSize: '12px', color: '#5a7fa8', flexShrink: 0 }}>{row.label}</span>
                  <span style={{ fontSize: '12px', fontWeight: '600', color: '#0d2246', textAlign: 'right', wordBreak: 'break-all' }}>
                    {row.value}
                    {row.copyable && row.value && (
                      <button onClick={() => copy(row.value)} style={{ marginLeft: '8px', background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '12px' }}>📋</button>
                    )}
                  </span>
                </div>
              ))}
            </div>

            <button
              onClick={() => navigate('/support')}
              style={{ width: '100%', background: '#f0f5fb', color: '#0d2246', border: '1px solid #c5d5e8', borderRadius: '10px', padding: '14px', fontSize: '14px', fontWeight: '500', cursor: 'pointer' }}>
              Report a problem with this transaction
            </button>
          </>
        )}
      </div>
    </div>
  )
}

export default TransactionDetails