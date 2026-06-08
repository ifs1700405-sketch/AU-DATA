import { useNavigate } from 'react-router-dom'

const SupportCenter = () => {
  const navigate = useNavigate()

  return (
    <div className="app-container">
      <div style={{ background: '#0d2246', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/dashboard')} style={{ background: 'transparent', border: 'none', color: '#7aa3cc', fontSize: '20px', cursor: 'pointer' }}>←</button>
        <h2 style={{ color: '#ffffff', fontSize: '16px', fontWeight: '600' }}>Support Center</h2>
      </div>

      <div style={{ padding: '30px 20px' }}>

        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <div style={{ fontSize: '60px', marginBottom: '12px' }}>🎧</div>
          <h3 style={{ fontSize: '20px', fontWeight: '700', color: '#0d2246', marginBottom: '8px' }}>How can we help?</h3>
          <p style={{ fontSize: '13px', color: '#5a7fa8', lineHeight: '1.6' }}>Our support team is ready to assist you anytime</p>
        </div>

        <a href="https://wa.me/2348169992202?text=Hi%20SIF%20Support%2C%20I%20need%20help%20with..." target="_blank" rel="noreferrer" style={{ textDecoration: 'none', display: 'block', marginBottom: '16px' }}>
          <div style={{ background: '#ffffff', border: '1px solid #e8f0f8', borderRadius: '16px', padding: '20px', display: 'flex', alignItems: 'center', gap: '16px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
            <div style={{ width: '56px', height: '56px', background: '#e8f8ef', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', flexShrink: 0 }}>💬</div>
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: '15px', fontWeight: '700', color: '#0d2246', marginBottom: '4px' }}>Direct WhatsApp Chat</p>
              <p style={{ fontSize: '12px', color: '#5a7fa8', lineHeight: '1.5' }}>Chat directly with our support agent. We typically reply within minutes.</p>
              <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <div style={{ width: '8px', height: '8px', background: '#25d366', borderRadius: '50%' }}></div>
                <span style={{ fontSize: '11px', color: '#25d366', fontWeight: '600' }}>Usually replies instantly</span>
              </div>
            </div>
            <span style={{ color: '#5a7fa8', fontSize: '18px' }}>›</span>
          </div>
        </a>

        <a href="https://chat.whatsapp.com/Fb2Gi5hCFPREr2eXPBUQbJ" target="_blank" rel="noreferrer" style={{ textDecoration: 'none', display: 'block', marginBottom: '16px' }}>
          <div style={{ background: '#ffffff', border: '1px solid #e8f0f8', borderRadius: '16px', padding: '20px', display: 'flex', alignItems: 'center', gap: '16px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
            <div style={{ width: '56px', height: '56px', background: '#e8f0fb', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', flexShrink: 0 }}>👥</div>
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: '15px', fontWeight: '700', color: '#0d2246', marginBottom: '4px' }}>Join SIF Community</p>
              <p style={{ fontSize: '12px', color: '#5a7fa8', lineHeight: '1.5' }}>Join our WhatsApp community for updates, tips and connect with other SIF users.</p>
              <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <div style={{ width: '8px', height: '8px', background: '#7aa3cc', borderRadius: '50%' }}></div>
                <span style={{ fontSize: '11px', color: '#7aa3cc', fontWeight: '600' }}>Active community</span>
              </div>
            </div>
            <span style={{ color: '#5a7fa8', fontSize: '18px' }}>›</span>
          </div>
        </a>

        <a href="mailto:ibrahimsani022@gmail.com" style={{ textDecoration: 'none', display: 'block', marginBottom: '24px' }}>
          <div style={{ background: '#ffffff', border: '1px solid #e8f0f8', borderRadius: '16px', padding: '20px', display: 'flex', alignItems: 'center', gap: '16px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
            <div style={{ width: '56px', height: '56px', background: '#fef3e8', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', flexShrink: 0 }}>📧</div>
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: '15px', fontWeight: '700', color: '#0d2246', marginBottom: '4px' }}>Email Support</p>
              <p style={{ fontSize: '12px', color: '#5a7fa8', lineHeight: '1.5' }}>Send us an email and we will get back to you as soon as possible.</p>
              <p style={{ fontSize: '11px', color: '#b07c00', fontWeight: '600', marginTop: '6px' }}>ibrahimsani022@gmail.com</p>
            </div>
            <span style={{ color: '#5a7fa8', fontSize: '18px' }}>›</span>
          </div>
        </a>

        <div style={{ background: '#f0f5fb', borderRadius: '12px', padding: '16px', textAlign: 'center' }}>
          <p style={{ fontSize: '13px', fontWeight: '600', color: '#0d2246', marginBottom: '6px' }}>Support Hours</p>
          <p style={{ fontSize: '12px', color: '#5a7fa8', lineHeight: '1.6' }}>Monday - Saturday: 8AM - 10PM</p>
          <p style={{ fontSize: '12px', color: '#5a7fa8' }}>Sunday: 10AM - 6PM</p>
        </div>

      </div>
    </div>
  )
}

export default SupportCenter