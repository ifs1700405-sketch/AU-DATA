import { useLocation, useNavigate } from 'react-router-dom'

const TransactionResult = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { success, message, amount, description, type } = location.state || {}

  return (
    <div className="app-container">
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '30px 20px', background: '#ffffff' }}>

        {/* Icon */}
        <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: success ? '#e6f5ee' : '#fdecea', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '36px', marginBottom: '20px' }}>
          {success ? '✅' : '❌'}
        </div>

        {/* Title */}
        <h2 style={{ fontSize: '22px', fontWeight: '700', color: '#0d2246', marginBottom: '8px', textAlign: 'center' }}>
          {success ? 'Transaction Successful!' : 'Transaction Failed'}
        </h2>

        {/* Amount */}
        {amount && (
          <p style={{ fontSize: '32px', fontWeight: '700', color: success ? '#1a7f4b' : '#c0392b', marginBottom: '8px' }}>
            ₦{parseFloat(amount).toLocaleString()}
          </p>
        )}

        {/* Description */}
        <p style={{ fontSize: '14px', color: '#5a7fa8', textAlign: 'center', marginBottom: '8px' }}>
          {description}
        </p>

        {/* Message */}
        <div style={{ background: success ? '#e6f5ee' : '#fdecea', borderRadius: '12px', padding: '14px 20px', marginBottom: '30px', textAlign: 'center', width: '100%' }}>
          <p style={{ fontSize: '13px', color: success ? '#1a7f4b' : '#c0392b', fontWeight: '500' }}>
            {message}
          </p>
        </div>

        {/* What happened */}
        {!success && (
          <div style={{ background: '#fff5e0', borderRadius: '12px', padding: '14px', marginBottom: '24px', width: '100%' }}>
            <p style={{ fontSize: '12px', color: '#b07c00', textAlign: 'center' }}>
              ⚠️ Your wallet was not debited. Please try again.
            </p>
          </div>
        )}

        {/* Button */}
        <button
          onClick={() => navigate('/dashboard')}
          className="btn-primary">
          Back to Dashboard
        </button>

        {success && (
          <button
            onClick={() => navigate(type === 'airtime' ? '/buy-airtime' : '/buy-data')}
            style={{ width: '100%', background: 'transparent', color: '#0d2246', border: '1px solid #c5d5e8', borderRadius: '10px', padding: '14px', fontSize: '14px', fontWeight: '500', cursor: 'pointer', marginTop: '10px' }}>
            Buy Again
          </button>
        )}

      </div>
    </div>
  )
}

export default TransactionResult