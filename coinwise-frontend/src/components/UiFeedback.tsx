import React from 'react';

export const TableSkeleton: React.FC<{ rows?: number; cols?: number }> = ({
  rows = 5,
  cols = 6
}) => (
  <div className="skeleton-table" aria-busy="true" aria-label="Loading records">
    {Array.from({ length: rows }).map((_, rowIdx) => (
      <div className="skeleton-row" key={rowIdx}>
        {Array.from({ length: cols }).map((__, colIdx) => (
          <div
            className="skeleton-block"
            style={{ height: 14, width: colIdx === 1 ? '140%' : '100%' }}
            key={colIdx}
          />
        ))}
      </div>
    ))}
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description?: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="empty-state-rich">
    <div className="empty-state-icon" aria-hidden="true">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="9" y1="13" x2="15" y2="13" />
        <line x1="9" y1="17" x2="13" y2="17" />
      </svg>
    </div>
    <h4>{title}</h4>
    {description && <p className="text-secondary">{description}</p>}
    {action && <div className="empty-state-action">{action}</div>}
  </div>
);

export const PasswordStrengthMeter: React.FC<{ password: string }> = ({ password }) => {
  if (!password) return null;

  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1;

  const level = score <= 1 ? 'weak' : score === 2 ? 'fair' : score === 3 ? 'good' : 'strong';
  const label = score <= 1 ? 'Weak' : score === 2 ? 'Fair' : score === 3 ? 'Good' : 'Strong';

  return (
    <div className="password-strength" aria-live="polite">
      <div className="strength-bars">
        {[1, 2, 3, 4].map((idx) => (
          <span
            key={idx}
            className={`strength-bar${idx <= score ? ` active ${level}` : ''}`}
          />
        ))}
      </div>
      <span className={`strength-label ${level}`}>{label}</span>
    </div>
  );
};
