import React, { useEffect, useState } from 'react';
import { transactionApi } from '../../api/services';
import type { TransactionResponse } from '../../types/api';
import { formatAmount, formatDateTime } from '../../utils/format';

export const TransactionHistoryPage: React.FC = () => {
  const [transactions, setTransactions] = useState<TransactionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLastPage, setIsLastPage] = useState(true);

  useEffect(() => {
    setLoading(true);
    transactionApi.getMyTransactions(currentPage, pageSize)
      .then((res) => {
        if (res.success && res.data) {
          setTransactions(res.data.content);
          setTotalElements(res.data.totalElements);
          setTotalPages(res.data.totalPages);
          setIsLastPage(res.data.last);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [currentPage, pageSize]);

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2>Transaction History</h2>
          <p className="subtitle">Complete audit trail of internal funds transferred and received.</p>
        </div>
      </div>

      <div className="card table-card">
        <div className="toolbar">
          <div>
            <span className="toolbar-label">PAGE SIZE:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(0);
              }}
              className="select-control"
            >
              <option value={5}>5 records</option>
              <option value={10}>10 records</option>
              <option value={20}>20 records</option>
            </select>
          </div>
          <div className="record-count">
            Total Transactions: <strong>{totalElements}</strong>
          </div>
        </div>

        {loading ? (
          <div className="state-msg">Loading transaction records...</div>
        ) : transactions.length === 0 ? (
          <div className="state-msg">No transactions found.</div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tx ID</th>
                  <th>Date &amp; Time</th>
                  <th>Counterparty</th>
                  <th>Account</th>
                  <th>Description</th>
                  <th>Type</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx.transactionId}>
                    <td className="font-mono">#{tx.transactionId}</td>
                    <td>{formatDateTime(tx.transactionDate)}</td>
                    <td>
                      <strong>
                        {tx.transactionType === 'DEBIT' ? tx.receiverCustomerName : tx.senderCustomerName}
                      </strong>
                    </td>
                    <td className="font-mono">
                      {tx.transactionType === 'DEBIT' ? tx.receiverAccountNumber : tx.senderAccountNumber}
                    </td>
                    <td className="text-secondary">{tx.description || 'Internal Transfer'}</td>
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

        {totalPages > 1 && (
          <div className="pagination-footer">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={currentPage === 0}
              onClick={() => setCurrentPage((p) => p - 1)}
            >
              ← Previous
            </button>
            <span className="page-info">Page {currentPage + 1} of {totalPages}</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={isLastPage}
              onClick={() => setCurrentPage((p) => p + 1)}
            >
              Next →
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
