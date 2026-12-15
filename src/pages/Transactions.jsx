import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../services/supabase'

const Transactions = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    fetchTransactions()
  }, [filter])

  const fetchTransactions = async () => {
    setLoading(true)
    let query = supabase
      .from('transactions')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (filter !== 'all') {
      query = query.eq('type', filter)
    }

    const { data } = await query
    setTransactions(data || [])
    setLoading(false)
  }

  const getStatusStyle = (status) => {
    const styles = {
      success: { background: '#e6f5ee', color: '#1a7f4b' },
      pending: { background: '#fff5e0', color: '#b07c00' },
      failed: { background: '#fdecea', color: '#c0392b' },
    }
    return styles[status] || styles.pending
  }

  const getTypeIcon = (type) => {
    const icons = {
      airtime: '📶',
      data: '📡',
      wallet_funding: '💳',
    }
    return icons[type] || '💰'
  }

  const getTypeLabel = (type) => {
    const labels = {
      airtime: 'Airtime',
      data: 'Data',
      wallet_funding: 'Wallet Funding',
    }
    return labels[type] || type
  }

  const filters = [
    { id: 'all', label: 'All' },
    { id: 'airtime', label: 'Airtime' },
    { id: 'data', label: 'Data' },
    { id: 'wallet_funding', label: 'Funding' },
  ]

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-NG', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <div className="app-container">

      {/* Header */}
      <div style={{
        background: '#0d2246',
        padding: '16px 20px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
      }}>
        <button
          onClick={() => navigate('/dashboard')}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#7aa3cc',
            fontSize: '20px',
            cursor: 'pointer',
          }}>
          ←
        </button>
        <h2 style={{ color: '#ffffff', fontSize: '16px', fontWeight: '600' }}>
          Transaction History
        </h2>
      </div>

      {/* Filter Tabs */}
      <div style={{
        display: 'flex',
        gap: '8px',
        padding: '12px 16px',
        background: '#ffffff',
        borderBottom: '1px solid #e8f0f8',
        overflowX: 'auto',
      }}>
        {filters.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            style={{
              background: filter === f.id ? '#0d2246' : '#f0f5fb',
              color: filter === f.id ? '#ffffff' : '#5a7fa8',
              border: 'none',
              borderRadius: '20px',
              padding: '6px 16px',
              fontSize: '12px',
              fontWeight: '600',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'all 0.2s',
            }}>
            {f.label}
          </button>
        ))}
      </div>

      <div style={{ padding: '16px' }}>

        {loading ? (
          <div style={{
            textAlign: 'center',
            padding: '40px',
            color: '#5a7fa8',
            fontSize: '13px',
          }}>
            Loading transactions...
          </div>
        ) : transactions.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '60px 20px',
            background: '#f0f5fb',
            borderRadius: '16px',
            marginTop: '20px',
          }}>
            <p style={{ fontSize: '40px', marginBottom: '12px' }}>📭</p>
            <p style={{
              fontSize: '15px',
              fontWeight: '600',
              color: '#0d2246',
              marginBottom: '6px',
            }}>
              No transactions yet
            </p>
            <p style={{ fontSize: '12px', color: '#5a7fa8' }}>
              Your transaction history will appear here
            </p>
          </div>
        ) : (
          <>
            {/* Transaction Count */}
            <p style={{
              fontSize: '12px',
              color: '#5a7fa8',
              marginBottom: '12px',
            }}>
              {transactions.length} transaction{transactions.length !== 1 ? 's' : ''} found
            </p>

            {/* Transaction List */}
            {transactions.map((txn) => (
              <div
                key={txn.id}
                onClick={() => navigate(`/transactions/${txn.id}`)}
                style={{
                  cursor: 'pointer',
                  background: '#ffffff',
                  border: '1px solid #e8f0f8',
                  borderRadius: '12px',
                  padding: '14px',
                  marginBottom: '10px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}>
                {/* Left Side */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{
                    width: '42px',
                    height: '42px',
                    background: '#f0f5fb',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '18px',
                    flexShrink: 0,
                  }}>
                    {getTypeIcon(txn.type)}
                  </div>
                  <div>
                    <p style={{
                      fontSize: '13px',
                      fontWeight: '600',
                      color: '#0d2246',
                      marginBottom: '2px',
                    }}>
                      {txn.description}
                    </p>
                    <p style={{ fontSize: '11px', color: '#5a7fa8', marginBottom: '4px' }}>
                      {formatDate(txn.created_at)}
                    </p>
                    <span style={{
                      fontSize: '10px',
                      padding: '2px 8px',
                      borderRadius: '20px',
                      fontWeight: '600',
                      ...getStatusStyle(txn.status),
                    }}>
                      {txn.status}
                    </span>
                  </div>
                </div>

                {/* Right Side */}
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <p style={{
                    fontSize: '15px',
                    fontWeight: '700',
                    color: txn.type === 'wallet_funding' ? '#1a7f4b' : '#c0392b',
                  }}>
                    {txn.type === 'wallet_funding' ? '+' : '-'}₦{parseFloat(txn.amount).toLocaleString()}
                  </p>
                  {txn.phone_number && (
                    <p style={{ fontSize: '11px', color: '#5a7fa8', marginTop: '4px' }}>
                      {txn.phone_number}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </>
        )}
      </div>

      {/* Bottom padding */}
      <div style={{ height: '20px' }} />

    </div>
  )
}

export default Transactions