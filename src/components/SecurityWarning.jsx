import React, { useEffect, useState } from 'react';

const SecurityWarning = () => {
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Check if page was loaded from a copied URL (no referrer or external referrer)
    const isDirectAccess = !document.referrer || !document.referrer.includes(window.location.hostname);
    const hasSession = sessionStorage.getItem('labpulse_activeTab');
    
    // Show warning if accessing directly with an active session
    if (isDirectAccess && hasSession) {
      setShow(true);
    }

    // Add copy prevention
    const handleCopy = (e) => {
      if (window.location.pathname !== '/') {
        e.preventDefault();
        alert('⚠️ Security Warning: Copying and sharing session URLs is not allowed. Each session is unique and tied to your login.');
      }
    };

    document.addEventListener('copy', handleCopy);

    return () => {
      document.removeEventListener('copy', handleCopy);
    };
  }, []);

  if (!show) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      background: 'linear-gradient(135deg, #d32f2f 0%, #c62828 100%)',
      color: 'white',
      padding: '0.75rem 1rem',
      textAlign: 'center',
      zIndex: 10000,
      boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
      fontSize: '0.9rem',
      fontWeight: '500'
    }}>
      <span style={{ marginRight: '0.5rem' }}>⚠️</span>
      Security Notice: This session is protected. Do not share this URL with others.
      <button 
        onClick={() => setShow(false)}
        style={{
          marginLeft: '1rem',
          background: 'rgba(255,255,255,0.2)',
          border: '1px solid rgba(255,255,255,0.3)',
          color: 'white',
          padding: '0.25rem 0.75rem',
          borderRadius: '4px',
          cursor: 'pointer',
          fontSize: '0.85rem'
        }}
      >
        I Understand
      </button>
    </div>
  );
};

export default SecurityWarning;
