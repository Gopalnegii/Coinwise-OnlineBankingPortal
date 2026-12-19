import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { customerApi, transactionApi } from '../../api/services';
import { EmptyState, TableSkeleton } from '../../components/UiFeedback';
import type { TransactionResponse } from '../../types/api';
import { formatAmount, formatDateTime } from '../../utils/format';

export const OfficerDashboardPage: React.FC = () => {
  const [customerCount, setCustomerCount] = useState<number | null>(null);
  const [transactionCount, setTransactionCount] = useState<number | null>(null);
  const [recentTransactions, setRecentTransactions] = useState<TransactionResponse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    customerApi.getAll()
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setCustomerCount(res.data.length);
        }
      })
      .catch(() => {});

    transactionApi.getAll(0, 6)
      .then((res) => {
        if (res.success && res.data && Array.isArray(res.data.content)) {
          setTransactionCount(res.data.totalElements);
          setRecentTransactions(res.data.content);
        }
      })
      .catch(() => setRecentTransactions([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2>Branch Officer Operations</h2>
          <p className="subtitle">Customer onboarding, account lifecycle management and transaction monitoring.</p>
        </div>
        <div>
          <Link to="/officer/customers" className="btn btn-primary">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="8.5" cy="7" r="4" />
              <line x1="20" y1="8" x2="20" y2="14" /><line x1="23" y1="11" x2="17" y2="11" />
            </svg>
            <span>Onboard Customer</span>
          </Link>
        </div>
      </div>

      <div className="metrics-grid">
        <div className="card metric-card">
          <div className="metric-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" />
            </svg>
          </div>
          <div className="metric-content">
            <span className="label">REGISTERED CUSTOMERS</span>
            <span className="val">
              {customerCount !== null ? customerCount : <span className="skeleton-block" style={{ display: 'inline-block', width: 48, height: 26 }} />}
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
            <span className="label">TOTAL TRANSACTIONS</span>
            <span className="val">
              {transactionCount !== null ? transactionCount : <span className="skeleton-block" style={{ display: 'inline-block', width: 48, height: 26 }} />}
            </span>
          </div>
        </div>

        <div className="card metric-card">
          <div className="metric-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
          </div>
          <div className="metric-content">
            <span className="label">SYSTEM STATUS</span>
            <span className="val text-success">ONLINE</span>
          </div>
        </div>
      </div>

      <div className="card table-card">
        <div className="card-header">
          <div>
            <h3>Recent Portal Transactions</h3>
            <p className="subtitle">Latest fund transfers processed across all branches</p>
          </div>
          <Link to="/officer/transactions" className="view-all-link">View All Audits →</Link>
        </div>

        {loading ? (
          <TableSkeleton rows={5} cols={7} />
        ) : recentTransactions.length === 0 ? (
          <EmptyState
            title="No transactions recorded yet"
            description="Fund transfers across Coinwise branches will appear here."
          />
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tx ID</th>
                  <th>Date &amp; Time</th>
                  <th>Sender Customer</th>
                  <th>Sender Account</th>
                  <th>Receiver Customer</th>
                  <th>Receiver Account</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {recentTransactions.map((tx) => (
                  <tr key={tx.transactionId}>
                    <td className="font-mono">#{tx.transactionId}</td>
                    <td>{formatDateTime(tx.transactionDate)}</td>
                    <td><strong>{tx.senderCustomerName}</strong></td>
                    <td className="font-mono">{tx.senderAccountNumber}</td>
                    <td><strong>{tx.receiverCustomerName}</strong></td>
                    <td className="font-mono">{tx.receiverAccountNumber}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--color-primary)' }}>
                      ₹{formatAmount(tx.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
