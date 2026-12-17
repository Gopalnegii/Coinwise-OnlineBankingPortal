import React, { useEffect, useState } from 'react';
import { transactionApi } from '../../api/services';
import type { TransactionResponse } from '../../types/api';
import { formatAmount, formatDateTime } from '../../utils/format';

export const OfficerTransactionsPage: React.FC = () => {
  const [transactions, setTransactions] = useState<TransactionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLastPage, setIsLastPage] = useState(true);

  useEffect(() => {
    setLoading(true);
    transactionApi.getAll(currentPage, pageSize)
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
          <h2>Portal Transactions Audit</h2>
          <p className="subtitle">Complete administrative view of all completed fund transfers across the system.</p>
        </div>
      </div>

      <div className="card table-card">
        <div className="toolbar">
          <div className="record-count">
            Total Completed Transfers: <strong>{totalElements}</strong>
          </div>
          <div className="page-size-selector">
            <label htmlFor="audit-page-size">SHOW:</label>
            <select
              id="audit-page-size"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(0);
              }}
              className="select-control"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="state-msg">Loading audit records...</div>
        ) : transactions.length === 0 ? (
          <div className="state-msg">No transactions recorded.</div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tx ID</th>
                  <th>Timestamp</th>
                  <th>Sender Name</th>
                  <th>Sender Account</th>
                  <th>Receiver Name</th>
                  <th>Receiver Account</th>
                  <th>Description</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx.transactionId}>
                    <td className="font-mono">#{tx.transactionId}</td>
                    <td>{formatDateTime(tx.transactionDate)}</td>
                    <td><strong>{tx.senderCustomerName}</strong></td>
                    <td className="font-mono">{tx.senderAccountNumber}</td>
                    <td><strong>{tx.receiverCustomerName}</strong></td>
                    <td className="font-mono">{tx.receiverAccountNumber}</td>
                    <td className="text-secondary">{tx.description || 'Internal transfer'}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--color-primary)' }}>
                      ₹{formatAmount(tx.amount)}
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
