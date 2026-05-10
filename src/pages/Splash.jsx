import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const Splash = () => {
  const navigate = useNavigate()
  const { user } = useAuth()

  useEffect(() => {
    const timer = setTimeout(() => {
      if (user) {
        navigate('/dashboard')
      } else {
        navigate('/login')
      }
    }, 3000)

    return () => clearTimeout(timer)
  }, [user, navigate])

  return (
    <div style={{
      minHeight: '100vh',
      background: '#0d2246',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      {/* Logo */}
      <div style={{ textAlign: 'center', marginBottom: '16px' }}>
        <h1 style={{
          fontSize: '64px',
          fontWeight: '700',
          color: '#ffffff',
          letterSpacing: '6px',
        }}>
          SIF
        </h1>
        <p style={{
          fontSize: '14px',
          color: '#7aa3cc',
          letterSpacing: '2px',
          marginTop: '8px',
        }}>
          Smart. Instant. Flexible.
        </p>
      </div>

      {/* Loading dots */}
      <div style={{
        display: 'flex',
        gap: '8px',
        marginTop: '60px',
      }}>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: '#7aa3cc',
              animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite`,
            }}
          />
        ))}
      </div>

      {/* Bottom tag */}
      <p style={{
        position: 'absolute',
        bottom: '40px',
        fontSize: '12px',
        color: '#4a6a8a',
        letterSpacing: '1px',
      }}>
        Powered by SIF
      </p>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.3; transform: scale(0.8); }
          50% { opacity: 1; transform: scale(1.2); }
        }
      `}</style>
    </div>
  )
}

export default Splash