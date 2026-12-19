import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { AccountResponse, CustomerResponse, TransactionResponse } from '../types/api';

const BRAND_DARK: [number, number, number] = [23, 41, 35]; // #172923
const BRAND_PRIMARY: [number, number, number] = [36, 92, 69]; // #245C45
const BRAND_LIGHT: [number, number, number] = [234, 243, 238]; // #eaf3ee
const TEXT_MAIN: [number, number, number] = [32, 42, 37]; // #202A25
const TEXT_MUTED: [number, number, number] = [104, 117, 109]; // #68756D
const COLOR_SUCCESS: [number, number, number] = [35, 132, 91]; // #23845B
const COLOR_DANGER: [number, number, number] = [198, 83, 83]; // #C65353
const BORDER_COLOR: [number, number, number] = [227, 234, 229]; // #E3EAE5

function formatInr(amount: number): string {
  return `INR ${Number(amount).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

function formatPdfDate(iso?: string): string {
  if (!iso) return '-';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
}

function formatPeriodLabel(startDate?: string, endDate?: string): string {
  if (startDate && endDate) {
    return `${startDate} to ${endDate}`;
  }
  return 'All Available Transactions (Current View)';
}

function buildStatementReference(): string {
  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `CW-STMT-${stamp}-${rand}`;
}

export interface CustomerStatementOptions {
  transactions: TransactionResponse[];
  customer?: CustomerResponse | null;
  account?: AccountResponse | null;
  startDate?: string;
  endDate?: string;
}

export interface AuditStatementOptions {
  transactions: TransactionResponse[];
  startDate?: string;
  endDate?: string;
  generatedBy?: string;
}

function drawDocumentHeader(
  doc: jsPDF,
  title: string,
  subtitle: string,
  statementRef: string
): void {
  const pageWidth = doc.internal.pageSize.getWidth();

  // Top dark emerald band
  doc.setFillColor(...BRAND_DARK);
  doc.rect(0, 0, pageWidth, 30, 'F');

  // Accent stripe
  doc.setFillColor(...BRAND_PRIMARY);
  doc.rect(0, 30, pageWidth, 2.5, 'F');

  // Left brand identity
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('COINWISE BANK', 14, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(180, 205, 192);
  doc.text('ONLINE BANKING PORTAL  |  SECURE DIGITAL STATEMENT', 14, 21);

  // Right document title & metadata
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(title, pageWidth - 14, 12.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(210, 224, 216);
  doc.text(subtitle, pageWidth - 14, 18.5, { align: 'right' });
  doc.text(`Ref: ${statementRef}`, pageWidth - 14, 24, { align: 'right' });
}

function drawFooters(doc: jsPDF): void {
  const pageCount = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);

    doc.setDrawColor(...BORDER_COLOR);
    doc.setLineWidth(0.3);
    doc.line(14, pageHeight - 16, pageWidth - 14, pageHeight - 16);

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7.5);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(
      'This is a computer-generated statement issued by Coinwise Online Banking Portal and does not require a physical signature.',
      14,
      pageHeight - 10.5
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 14, pageHeight - 10.5, { align: 'right' });
  }
}

export function downloadCustomerStatementPdf({
  transactions,
  customer,
  account,
  startDate,
  endDate
}: CustomerStatementOptions): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const statementRef = buildStatementReference();
  const generatedOn = formatPdfDate(new Date().toISOString());

  drawDocumentHeader(doc, 'ACCOUNT STATEMENT', 'INR Savings / Primary Account', statementRef);

  // Account & Customer Information Box
  doc.setFillColor(...BRAND_LIGHT);
  doc.setDrawColor(...BORDER_COLOR);
  doc.roundedRect(14, 38, pageWidth - 28, 30, 2, 2, 'FD');

  doc.setFontSize(8);
  doc.setTextColor(...TEXT_MUTED);
  doc.setFont('helvetica', 'bold');
  doc.text('ACCOUNT HOLDER', 19, 45);
  doc.text('ACCOUNT NUMBER', 110, 45);
  doc.text('STATEMENT PERIOD', 19, 57);
  doc.text('GENERATED ON', 110, 57);

  doc.setFontSize(9.5);
  doc.setTextColor(...TEXT_MAIN);
  doc.setFont('helvetica', 'bold');
  doc.text(customer?.fullName || account?.customerName || 'Account Holder', 19, 50.5);
  doc.text(account?.accountNumber || 'N/A', 110, 50.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(formatPeriodLabel(startDate, endDate), 19, 62.5);
  doc.text(generatedOn, 110, 62.5);

  // Compute Summary Totals
  let totalCredits = 0;
  let totalDebits = 0;
  for (const tx of transactions) {
    if (tx.transactionType === 'CREDIT') totalCredits += tx.amount;
    if (tx.transactionType === 'DEBIT') totalDebits += tx.amount;
  }

  // Summary KPI Row (4 cards)
  const cardY = 74;
  const cardGap = 4;
  const cardWidth = (pageWidth - 28 - cardGap * 3) / 4;
  const summaryCards = [
    { label: 'TOTAL CREDITS', value: formatInr(totalCredits), color: COLOR_SUCCESS },
    { label: 'TOTAL DEBITS', value: formatInr(totalDebits), color: COLOR_DANGER },
    { label: 'TRANSACTIONS', value: String(transactions.length), color: TEXT_MAIN },
    {
      label: 'AVAILABLE BALANCE',
      value: account ? formatInr(account.balance) : '-',
      color: BRAND_PRIMARY
    }
  ];

  summaryCards.forEach((card, idx) => {
    const x = 14 + idx * (cardWidth + cardGap);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...BORDER_COLOR);
    doc.roundedRect(x, cardY, cardWidth, 16, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(card.label, x + 3.5, cardY + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...card.color);
    doc.text(card.value, x + 3.5, cardY + 12);
  });

  // Section heading
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...BRAND_PRIMARY);
  doc.text('TRANSACTION DETAILS', 14, 98);

  // Transaction Table
  const tableRows = transactions.map((tx) => {
    const isCredit = tx.transactionType === 'CREDIT';
    const counterparty = isCredit ? tx.senderCustomerName : tx.receiverCustomerName;
    const acct = isCredit ? tx.senderAccountNumber : tx.receiverAccountNumber;
    return [
      `TXN-${tx.transactionId}`,
      formatPdfDate(tx.transactionDate),
      `${counterparty}\n${acct}`,
      tx.description || 'Internal Transfer',
      tx.transactionType || '-',
      `${isCredit ? '+' : '-'}${formatInr(tx.amount)}`
    ];
  });

  autoTable(doc, {
    startY: 101,
    head: [['Ref ID', 'Date & Time', 'Counterparty / Account', 'Description', 'Type', 'Amount']],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: BRAND_PRIMARY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
      cellPadding: 3
    },
    bodyStyles: {
      textColor: TEXT_MAIN,
      fontSize: 7.5,
      cellPadding: 2.8,
      lineColor: BORDER_COLOR,
      lineWidth: 0.2,
      valign: 'middle'
    },
    alternateRowStyles: {
      fillColor: [248, 250, 248]
    },
    columnStyles: {
      0: { cellWidth: 20, fontStyle: 'bold' },
      1: { cellWidth: 32 },
      2: { cellWidth: 42 },
      3: { cellWidth: 'auto' },
      4: { cellWidth: 16, halign: 'center', fontStyle: 'bold' },
      5: { cellWidth: 32, halign: 'right', fontStyle: 'bold' }
    },
    didParseCell: (data) => {
      if (data.section === 'body' && (data.column.index === 4 || data.column.index === 5)) {
        const raw = transactions[data.row.index];
        if (raw?.transactionType === 'CREDIT') {
          data.cell.styles.textColor = COLOR_SUCCESS;
        } else if (raw?.transactionType === 'DEBIT') {
          data.cell.styles.textColor = COLOR_DANGER;
        }
      }
    },
    margin: { left: 14, right: 14, bottom: 22 }
  });

  // Closing notice below table
  const finalY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 140;
  const pageHeight = doc.internal.pageSize.getHeight();
  if (finalY < pageHeight - 36) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...TEXT_MUTED);
    doc.text('*** End of Statement ***', pageWidth / 2, finalY + 10, { align: 'center' });
  }

  drawFooters(doc);

  const accountSuffix = account?.accountNumber ? `-${account.accountNumber}` : '';
  const dateSuffix = new Date().toISOString().slice(0, 10);
  doc.save(`Coinwise-Statement${accountSuffix}-${dateSuffix}.pdf`);
}

export function downloadAuditReportPdf({
  transactions,
  startDate,
  endDate,
  generatedBy
}: AuditStatementOptions): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const statementRef = buildStatementReference();
  const generatedOn = formatPdfDate(new Date().toISOString());

  drawDocumentHeader(doc, 'TRANSACTION AUDIT REPORT', 'Administrative Portal Export', statementRef);

  // Metadata box
  doc.setFillColor(...BRAND_LIGHT);
  doc.setDrawColor(...BORDER_COLOR);
  doc.roundedRect(14, 38, pageWidth - 28, 18, 2, 2, 'FD');

  const totalVolume = transactions.reduce((sum, tx) => sum + tx.amount, 0);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...TEXT_MUTED);
  doc.text('REPORT PERIOD', 19, 44);
  doc.text('GENERATED BY', 105, 44);
  doc.text('GENERATED ON', 170, 44);
  doc.text('TOTAL VOLUME', 235, 44);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...TEXT_MAIN);
  doc.text(formatPeriodLabel(startDate, endDate), 19, 50.5);
  doc.text(generatedBy || 'Administrator', 105, 50.5);
  doc.text(generatedOn, 170, 50.5);
  doc.setTextColor(...BRAND_PRIMARY);
  doc.text(formatInr(totalVolume), 235, 50.5);

  const tableRows = transactions.map((tx) => [
    `TXN-${tx.transactionId}`,
    formatPdfDate(tx.transactionDate),
    `${tx.senderCustomerName}\n${tx.senderAccountNumber}`,
    `${tx.receiverCustomerName}\n${tx.receiverAccountNumber}`,
    tx.description || 'Internal Transfer',
    formatInr(tx.amount)
  ]);

  autoTable(doc, {
    startY: 62,
    head: [['Ref ID', 'Date & Time', 'Sender / Account', 'Receiver / Account', 'Description', 'Amount']],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: BRAND_PRIMARY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
      cellPadding: 3.2
    },
    bodyStyles: {
      textColor: TEXT_MAIN,
      fontSize: 8,
      cellPadding: 3,
      lineColor: BORDER_COLOR,
      lineWidth: 0.2,
      valign: 'middle'
    },
    alternateRowStyles: {
      fillColor: [248, 250, 248]
    },
    columnStyles: {
      0: { cellWidth: 24, fontStyle: 'bold' },
      1: { cellWidth: 38 },
      2: { cellWidth: 55 },
      3: { cellWidth: 55 },
      4: { cellWidth: 'auto' },
      5: { cellWidth: 36, halign: 'right', fontStyle: 'bold', textColor: BRAND_PRIMARY }
    },
    margin: { left: 14, right: 14, bottom: 22 }
  });

  drawFooters(doc);

  const dateSuffix = new Date().toISOString().slice(0, 10);
  doc.save(`Coinwise-Audit-Report-${dateSuffix}.pdf`);
}
