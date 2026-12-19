import React, { useEffect, useState } from 'react';
import { transactionApi } from '../../api/services';
import { EmptyState, TableSkeleton } from '../../components/UiFeedback';
import { useToast } from '../../context/ToastContext';
import type { TransactionResponse } from '../../types/api';
import { exportTransactionsCsv } from '../../utils/csv';
import { formatAmount, formatDateTime } from '../../utils/format';

export const OfficerTransactionsPage: React.FC = () => {
  const { showToast } = useToast();

  const [transactions, setTransactions] = useState<TransactionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [appliedStart, setAppliedStart] = useState('');
  const [appliedEnd, setAppliedEnd] = useState('');
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLastPage, setIsLastPage] = useState(true);

  useEffect(() => {
    setLoading(true);
    transactionApi.getAll(currentPage, pageSize, appliedStart || undefined, appliedEnd || undefined)
      .then((res) => {
        if (res.success && res.data) {
          setTransactions(res.data.content);
          setTotalElements(res.data.totalElements);
          setTotalPages(res.data.totalPages);
          setIsLastPage(res.data.last);
        }
      })
      .catch(() => showToast('Failed to load audit records.', 'error'))
      .finally(() => setLoading(false));
  }, [currentPage, pageSize, appliedStart, appliedEnd, showToast]);

  const handleApplyFilter = () => {
    if ((startDate && !endDate) || (!startDate && endDate)) {
      showToast('Please select both start and end dates.', 'info');
      return;
    }
    if (startDate && endDate && startDate > endDate) {
      showToast('Start date cannot be after end date.', 'error');
      return;
    }
    setCurrentPage(0);
    setAppliedStart(startDate);
    setAppliedEnd(endDate);
  };

  const handleClearFilter = () => {
    setStartDate('');
    setEndDate('');
    setAppliedStart('');
    setAppliedEnd('');
    setCurrentPage(0);
  };

  const handleExportCsv = () => {
    if (transactions.length === 0) {
      showToast('No transactions to export.', 'info');
      return;
    }
    exportTransactionsCsv(transactions, `coinwise-audit-page-${currentPage + 1}.csv`, false);
    showToast('Audit log exported as CSV.', 'success');
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2>Portal Transactions Audit</h2>
          <p className="subtitle">Complete administrative view of all completed fund transfers across the system.</p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportCsv}>
          Export CSV
        </button>
      </div>

      <div className="card table-card">
        <div className="toolbar">
          <div className="filter-group">
            <input
              type="date"
              className="select-control"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              aria-label="Start date"
            />
            <span className="text-secondary">to</span>
            <input
              type="date"
              className="select-control"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              aria-label="End date"
            />
            <button type="button" className="btn btn-primary btn-xs" onClick={handleApplyFilter}>
              Filter
            </button>
            {(appliedStart || appliedEnd) && (
              <button type="button" className="btn btn-secondary btn-xs" onClick={handleClearFilter}>
                Clear
              </button>
            )}
          </div>

          <div className="toolbar-right">
            <select
              id="audit-page-size"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(0);
              }}
              className="select-control"
              aria-label="Show records"
            >
              <option value={10}>10 / page</option>
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
            </select>
            <div className="record-count">
              Total: <strong>{totalElements}</strong>
            </div>
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={6} cols={8} />
        ) : transactions.length === 0 ? (
          <EmptyState
            title="No transactions recorded"
            description={
              appliedStart || appliedEnd
                ? 'No transfers match the selected date range.'
                : 'Completed transfers across all accounts will appear here.'
            }
            action={
              (appliedStart || appliedEnd) ? (
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleClearFilter}>
                  Clear Filters
                </button>
              ) : undefined
            }
          />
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
