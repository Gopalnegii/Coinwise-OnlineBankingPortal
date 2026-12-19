import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { bankAccountApi, customerApi, transactionApi } from '../../api/services';
import { EmptyState, TableSkeleton } from '../../components/UiFeedback';
import { useToast } from '../../context/ToastContext';
import type { AccountResponse, CustomerResponse, TransactionResponse } from '../../types/api';
import { formatAmount, formatDateTime } from '../../utils/format';

export const CustomerDashboardPage: React.FC = () => {
  const { showToast } = useToast();

  const [customer, setCustomer] = useState<CustomerResponse | null>(null);
  const [account, setAccount] = useState<AccountResponse | null>(null);
  const [loadingAccount, setLoadingAccount] = useState(true);
  const [recentTransactions, setRecentTransactions] = useState<TransactionResponse[]>([]);
  const [loadingTransactions, setLoadingTransactions] = useState(true);

  useEffect(() => {
    customerApi.getMyProfile().then((res) => {
      if (res.success && res.data) setCustomer(res.data);
    }).catch(() => {});

    bankAccountApi.getMyAccount()
      .then((res) => {
        if (res.success && res.data) setAccount(res.data);
      })
      .catch(() => {})
      .finally(() => setLoadingAccount(false));

    transactionApi.getMyTransactions(0, 10)
      .then((res) => {
        if (res.success && res.data) {
          setRecentTransactions(res.data.content);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingTransactions(false));
  }, []);

  const cashflow = useMemo(() => {
    let credited = 0;
    let debited = 0;
    for (const tx of recentTransactions) {
      if (tx.transactionType === 'CREDIT') credited += tx.amount;
      if (tx.transactionType === 'DEBIT') debited += tx.amount;
    }
    const maxVal = Math.max(credited, debited, 1);
    return {
      credited,
      debited,
      creditPct: Math.round((credited / maxVal) * 100),
      debitPct: Math.round((debited / maxVal) * 100)
    };
  }, [recentTransactions]);

  const handleCopyAccount = async () => {
    if (!account?.accountNumber) return;
    try {
      await navigator.clipboard.writeText(account.accountNumber);
      showToast('Account number copied', 'success');
    } catch {
      showToast(`Account number: ${account.accountNumber}`, 'info');
    }
  };

  const displayedTransactions = recentTransactions.slice(0, 5);

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2>Welcome back, {customer?.fullName || 'Customer'}</h2>
          <p className="subtitle">Here is the latest overview of your Coinwise account.</p>
        </div>
        <Link to="/customer/transfer" className="btn btn-primary">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M17 1l4 4-4 4M3 11V9a4 4 0 014-4h14M7 23l-4-4 4-4M21 13v2a4 4 0 01-4 4H3" />
          </svg>
          <span>Send Money</span>
        </Link>
      </div>

      <div className="financial-cards-grid">
        <div className="balance-card">
          <div className="card-top">
            <span className="badge badge-success">{account?.status || 'ACTIVE'}</span>
          </div>

          <div className="balance-display">
            {loadingAccount ? (
              <div
                className="skeleton-block"
                style={{ width: 220, height: 44, opacity: 0.35 }}
              />
            ) : (
              <>
                <span className="currency-symbol">₹</span>
                <span className="balance-amount">{formatAmount(account?.balance)}</span>
              </>
            )}
          </div>

          <div className="card-bottom">
            <div>
              <span className="label">ACCOUNT NUMBER</span>
              <div className="account-copy-row">
                <span className="val">{account?.accountNumber || 'Loading...'}</span>
                {account?.accountNumber && (
                  <button
                    type="button"
                    className="btn-copy-inline"
                    onClick={handleCopyAccount}
                    title="Copy account number"
                    aria-label="Copy account number"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                      <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
                    </svg>
                  </button>
                )}
              </div>
            </div>
            <div>
              <span className="label">CURRENCY</span>
              <span className="val">INR (₹)</span>
            </div>
          </div>
        </div>

        <div className="quick-action-card card">
          <h3>Quick Transfer</h3>
          <p className="text-secondary">Instant account-to-account transfer within Coinwise Banking.</p>
          <div className="quick-actions-body">
            <Link to="/customer/transfer" className="action-btn">
              <div className="icon-circle">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </div>
              <span>New Transfer</span>
            </Link>
            <Link to="/customer/transactions" className="action-btn">
              <div className="icon-circle">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
              </div>
              <span>Statement</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Cashflow Summary Strip & Mini Chart */}
      <div className="summary-strip-grid">
        <div className="card metric-card">
          <div className="metric-icon" style={{ background: 'var(--color-success-bg)', color: 'var(--color-success)' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="19" x2="12" y2="5" /><polyline points="5 12 12 5 19 12" />
            </svg>
          </div>
          <div className="metric-content">
            <span className="label">TOTAL CREDITED (RECENT)</span>
            <span className="val text-success">
              {loadingTransactions ? '...' : `₹${formatAmount(cashflow.credited)}`}
            </span>
          </div>
        </div>

        <div className="card metric-card">
          <div className="metric-icon" style={{ background: 'var(--color-danger-bg)', color: 'var(--color-danger)' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19" /><polyline points="19 12 12 19 5 12" />
            </svg>
          </div>
          <div className="metric-content">
            <span className="label">TOTAL DEBITED (RECENT)</span>
            <span className="val text-danger">
              {loadingTransactions ? '...' : `₹${formatAmount(cashflow.debited)}`}
            </span>
          </div>
        </div>

        <div className="card mini-chart-card">
          <div className="mini-chart-bars">
            <div className="chart-bar-row">
              <div className="chart-bar-meta">
                <span>Incoming</span>
                <span className="text-success">₹{formatAmount(cashflow.credited)}</span>
              </div>
              <div className="chart-bar-track">
                <div className="chart-bar-fill credit" style={{ width: `${cashflow.creditPct}%` }} />
              </div>
            </div>
            <div className="chart-bar-row">
              <div className="chart-bar-meta">
                <span>Outgoing</span>
                <span className="text-danger">₹{formatAmount(cashflow.debited)}</span>
              </div>
              <div className="chart-bar-track">
                <div className="chart-bar-fill debit" style={{ width: `${cashflow.debitPct}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card table-card">
        <div className="card-header">
          <div>
            <h3>Recent Transactions</h3>
            <p className="text-secondary">Your latest internal transfers and credits</p>
          </div>
          <Link to="/customer/transactions" className="view-all-link">View All History →</Link>
        </div>

        {loadingTransactions ? (
          <TableSkeleton rows={4} cols={6} />
        ) : displayedTransactions.length === 0 ? (
          <EmptyState
            title="No transactions yet"
            description="Once you send or receive money, your recent transfers will appear here."
            action={
              <Link to="/customer/transfer" className="btn btn-primary btn-sm">
                Make your first transfer
              </Link>
            }
          />
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date &amp; Time</th>
                  <th>Counterparty</th>
                  <th>Account</th>
                  <th>Description</th>
                  <th>Type</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {displayedTransactions.map((tx) => (
                  <tr key={tx.transactionId}>
                    <td>{formatDateTime(tx.transactionDate)}</td>
                    <td>
                      <strong>
                        {tx.transactionType === 'DEBIT' ? tx.receiverCustomerName : tx.senderCustomerName}
                      </strong>
                    </td>
                    <td>
                      <code>
                        {tx.transactionType === 'DEBIT' ? tx.receiverAccountNumber : tx.senderAccountNumber}
                      </code>
                    </td>
                    <td className="text-secondary">{tx.description || 'Internal transfer'}</td>
                    <td>
                      <span className={`badge ${tx.transactionType === 'CREDIT' ? 'badge-success' : 'badge-danger'}`}>
                        {tx.transactionType}
                      </span>
                    </td>
                    <td
                      style={{ textAlign: 'right', fontWeight: 600 }}
                      className={tx.transactionType === 'CREDIT' ? 'text-success' : 'text-danger'}
                    >
                      {tx.transactionType === 'CREDIT' ? '+' : '-'}₹{formatAmount(tx.amount)}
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
