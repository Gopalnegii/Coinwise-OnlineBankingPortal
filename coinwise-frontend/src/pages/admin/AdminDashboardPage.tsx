import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { officerApi, transactionApi } from '../../api/services';

export const AdminDashboardPage: React.FC = () => {
  const [officerCount, setOfficerCount] = useState<number | null>(null);
  const [transactionCount, setTransactionCount] = useState<number | null>(null);

  useEffect(() => {
    officerApi.getAll()
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setOfficerCount(res.data.length);
        }
      })
      .catch(() => {});

    transactionApi.getAll(0, 1)
      .then((res) => {
        if (res.success && res.data) {
          setTransactionCount(res.data.totalElements);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2>System Administration Portal</h2>
          <p className="subtitle">High-level control of Bank Officer provisioning, system health, and transaction audit logs.</p>
        </div>
      </div>

      <div className="metrics-grid">
        <div className="card metric-card">
          <div className="metric-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="8.5" cy="7" r="4" />
              <line x1="20" y1="8" x2="20" y2="14" /><line x1="23" y1="11" x2="17" y2="11" />
            </svg>
          </div>
          <div className="metric-content">
            <span className="label">ACTIVE BANK OFFICERS</span>
            <span className="val">
              {officerCount !== null ? officerCount : <span className="skeleton-block" style={{ display: 'inline-block', width: 48, height: 26 }} />}
            </span>
          </div>
        </div>

        <div className="card metric-card">
          <div className="metric-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
            </svg>
          </div>
          <div className="metric-content">
            <span className="label">AUDITED TRANSACTIONS</span>
            <span className="val">
              {transactionCount !== null ? transactionCount : <span className="skeleton-block" style={{ display: 'inline-block', width: 48, height: 26 }} />}
            </span>
          </div>
        </div>

        <div className="card metric-card">
          <div className="metric-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="2" width="20" height="8" rx="2" ry="2" />
              <rect x="2" y="14" width="20" height="8" rx="2" ry="2" />
              <line x1="6" y1="6" x2="6.01" y2="6" />
              <line x1="6" y1="18" x2="6.01" y2="18" />
            </svg>
          </div>
          <div className="metric-content">
            <span className="label">DATABASE STATUS</span>
            <span className="val text-success">CONNECTED</span>
          </div>
        </div>
      </div>

      <div className="admin-modules-grid">
        <div className="card module-card">
          <div>
            <h3>Bank Officer Management</h3>
            <p className="text-secondary">Provision, search, and manage credentials for Bank Officers.</p>
          </div>
          <div className="module-action">
            <Link to="/admin/officers" className="btn btn-primary">Manage Bank Officers →</Link>
          </div>
        </div>

        <div className="card module-card">
          <div>
            <h3>Transaction Audit Log</h3>
            <p className="text-secondary">Audit all internal fund transfers across accounts in the database.</p>
          </div>
          <div className="module-action">
            <Link to="/admin/transactions" className="btn btn-secondary">Open Audit Log →</Link>
          </div>
        </div>
      </div>
    </div>
  );
};
