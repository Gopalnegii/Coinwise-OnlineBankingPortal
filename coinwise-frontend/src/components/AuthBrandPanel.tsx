import React from 'react';

export const AuthBrandPanel: React.FC = () => (
  <aside className="auth-brand-panel">
    <div className="auth-brand-top">
      <div className="auth-brand-mark">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v4M12 14v4M16 14v4" />
        </svg>
      </div>
      <div>
        <div className="auth-brand-name">COINWISE</div>
        <div className="auth-brand-sub">Private Banking</div>
      </div>
    </div>

    <div className="auth-editorial">
      <h2>Calm, deliberate banking built around clarity.</h2>
      <p>
        Manage balances, verify recipients before sending funds, authorize transfers
        with one-time email verification, and download formal PDF statements anytime.
      </p>
    </div>

    <div className="auth-trust-list">
      <div className="auth-trust-item">
        <span className="auth-trust-dot" />
        <span>Email OTP authorization on every internal transfer</span>
      </div>
      <div className="auth-trust-item">
        <span className="auth-trust-dot" />
        <span>Atomic ledger locking prevents duplicate debits</span>
      </div>
      <div className="auth-trust-item">
        <span className="auth-trust-dot" />
        <span>Role-based access for Customers, Officers &amp; Admins</span>
      </div>
    </div>
  </aside>
);
