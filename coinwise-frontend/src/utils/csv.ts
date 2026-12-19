import type { TransactionResponse } from '../types/api';

function escapeCsv(value: string | number | undefined | null): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTransactionsCsv(
  transactions: TransactionResponse[],
  filename: string,
  includeType: boolean
): void {
  const headers = includeType
    ? ['Tx ID', 'Date', 'Type', 'Counterparty', 'Account Number', 'Description', 'Amount (INR)']
    : ['Tx ID', 'Date', 'Sender Name', 'Sender Account', 'Receiver Name', 'Receiver Account', 'Description', 'Amount (INR)'];

  const rows = transactions.map((tx) => {
    if (includeType) {
      const counterparty = tx.transactionType === 'DEBIT' ? tx.receiverCustomerName : tx.senderCustomerName;
      const account = tx.transactionType === 'DEBIT' ? tx.receiverAccountNumber : tx.senderAccountNumber;
      const signedAmount = tx.transactionType === 'CREDIT' ? tx.amount : -tx.amount;
      return [
        tx.transactionId,
        tx.transactionDate,
        tx.transactionType || '',
        counterparty,
        account,
        tx.description || 'Internal Transfer',
        signedAmount.toFixed(2)
      ];
    }
    return [
      tx.transactionId,
      tx.transactionDate,
      tx.senderCustomerName,
      tx.senderAccountNumber,
      tx.receiverCustomerName,
      tx.receiverAccountNumber,
      tx.description || 'Internal Transfer',
      tx.amount.toFixed(2)
    ];
  });

  const csvContent = [
    headers.map(escapeCsv).join(','),
    ...rows.map((row) => row.map(escapeCsv).join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
