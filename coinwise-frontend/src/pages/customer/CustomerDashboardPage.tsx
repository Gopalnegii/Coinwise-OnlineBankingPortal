import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { bankAccountApi, customerApi, transactionApi } from '../../api/services';
import type { AccountResponse, CustomerResponse, TransactionResponse } from '../../types/api';
import { formatAmount, formatDateTime } from '../../utils/format';

export const CustomerDashboardPage: React.FC = () => {
  const [customer, setCustomer] = useState<CustomerResponse | null>(null);
  const [account, setAccount] = useState<AccountResponse | null>(null);
  const [recentTransactions, setRecentTransactions] = useState<TransactionResponse[]>([]);
  const [loadingTransactions, setLoadingTransactions] = useState(true);

  useEffect(() => {
    customerApi.getMyProfile().then((res) => {
      if (res.success && res.data) setCustomer(res.data);
    }).catch(() => {});

    bankAccountApi.getMyAccount().then((res) => {
      if (res.success && res.data) setAccount(res.data);
    }).catch(() => {});

    transactionApi.getMyTransactions(0, 5)
      .then((res) => {
        if (res.success && res.data) {
          setRecentTransactions(res.data.content);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingTransactions(false));
  }, []);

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
            <span className="currency-symbol">₹</span>
            <span className="balance-amount">{formatAmount(account?.balance)}</span>
          </div>

          <div className="card-bottom">
            <div>
              <span className="label">ACCOUNT NUMBER</span>
              <span className="val">{account?.accountNumber || 'Loading...'}</span>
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

      <div className="card">
        <div className="section-header">
          <div>
            <h3>Recent Transactions</h3>
            <p className="text-secondary">Your latest internal transfers and credits</p>
          </div>
          <Link to="/customer/transactions" className="view-all-link">View All History →</Link>
        </div>

        {loadingTransactions ? (
          <div className="loading-state">Loading transactions...</div>
        ) : recentTransactions.length === 0 ? (
          <div className="empty-state">
            <p>No transactions found for this account yet.</p>
          </div>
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
                {recentTransactions.map((tx) => (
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
