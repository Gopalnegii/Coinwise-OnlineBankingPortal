import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TransactionService } from '../../../core/services/transaction.service';
import { PageResponse, TransactionResponse } from '../../../core/models/api.models';

@Component({
  selector: 'app-transaction-history',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, DecimalPipe],
  template: `
    <div class="transactions-page">
      <div class="page-header">
        <div>
          <h2>Transaction History</h2>
          <p class="subtitle">Complete audit trail of internal funds transferred and received.</p>
        </div>
      </div>

      <div class="card table-card">
        <div class="toolbar">
          <div class="search-box">
            <span class="toolbar-label">PAGE SIZE:</span>
            <select [(ngModel)]="pageSize" (change)="onPageSizeChange()" class="select-control">
              <option [value]="5">5 records</option>
              <option [value]="10">10 records</option>
              <option [value]="20">20 records</option>
            </select>
          </div>
          <div class="record-count">
            Total Transactions: <strong>{{ totalElements }}</strong>
          </div>
        </div>

        <div *ngIf="loading" class="state-msg">
          Loading transaction records...
        </div>

        <div *ngIf="!loading && transactions.length === 0" class="state-msg">
          No transactions found.
        </div>

        <div *ngIf="!loading && transactions.length > 0" class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Tx ID</th>
                <th>Date & Time</th>
                <th>Counterparty</th>
                <th>Account</th>
                <th>Description</th>
                <th>Type</th>
                <th style="text-align: right;">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let tx of transactions">
                <td class="font-mono">#{{ tx.transactionId }}</td>
                <td>{{ tx.transactionDate | date:'mediumDate' }} {{ tx.transactionDate | date:'shortTime' }}</td>
                <td>
                  <strong>{{ tx.transactionType === 'DEBIT' ? tx.receiverCustomerName : tx.senderCustomerName }}</strong>
                </td>
                <td class="font-mono">
                  {{ tx.transactionType === 'DEBIT' ? tx.receiverAccountNumber : tx.senderAccountNumber }}
                </td>
                <td class="text-secondary">{{ tx.description || 'Internal Transfer' }}</td>
                <td>
                  <span class="badge" [ngClass]="tx.transactionType === 'CREDIT' ? 'badge-success' : 'badge-danger'">
                    {{ tx.transactionType }}
                  </span>
                </td>
                <td style="text-align: right; font-weight: 600;" [ngClass]="tx.transactionType === 'CREDIT' ? 'text-success' : 'text-danger'">
                  {{ tx.transactionType === 'CREDIT' ? '+' : '-' }}₹{{ tx.amount | number:'1.2-2' }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Pagination Controls -->
        <div class="pagination-footer" *ngIf="totalPages > 1">
          <button class="btn btn-secondary btn-sm" [disabled]="currentPage === 0" (click)="onPageChange(currentPage - 1)">
            ← Previous
          </button>
          <span class="page-info">
            Page {{ currentPage + 1 }} of {{ totalPages }}
          </span>
          <button class="btn btn-secondary btn-sm" [disabled]="isLastPage" (click)="onPageChange(currentPage + 1)">
            Next →
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .transactions-page {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .page-header {
      h2 { font-size: 22px; font-weight: 700; color: var(--color-text-main); }
      .subtitle { color: var(--color-text-secondary); font-size: 13px; }
    }

    .table-card {
      padding: 0;
      overflow: hidden;
    }

    .toolbar {
      padding: 16px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid var(--color-border);
      background-color: #fafcfb;

      .toolbar-label {
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.5px;
        color: var(--color-text-secondary);
        margin-right: 8px;
      }

      .select-control {
        padding: 6px 12px;
        border: 1px solid var(--color-border);
        border-radius: var(--radius-sm);
        background: #FFFFFF;
        font-size: 13px;
      }

      .record-count {
        font-size: 13px;
        color: var(--color-text-secondary);
      }
    }

    .font-mono { font-family: monospace; }
    .text-secondary { color: var(--color-text-secondary); }
    .text-success { color: var(--color-success); }
    .text-danger { color: var(--color-danger); }

    .state-msg {
      padding: 40px;
      text-align: center;
      color: var(--color-text-secondary);
      font-size: 14px;
    }

    .pagination-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 14px 20px;
      border-top: 1px solid var(--color-border);
      background-color: #fafcfb;

      .btn-sm {
        padding: 6px 14px;
        font-size: 13px;
      }

      .page-info {
        font-size: 13px;
        color: var(--color-text-secondary);
        font-weight: 500;
      }
    }
  `]
})
export class TransactionHistoryComponent implements OnInit {
  transactions: TransactionResponse[] = [];
  loading = false;
  currentPage = 0;
  pageSize = 10;
  totalElements = 0;
  totalPages = 0;
  isLastPage = true;

  constructor(private transactionService: TransactionService) {}

  ngOnInit(): void {
    this.loadTransactions();
  }

  loadTransactions(): void {
    this.loading = true;
    this.transactionService.getMyTransactions(this.currentPage, this.pageSize).subscribe({
      next: (res) => {
        this.loading = false;
        if (res.success && res.data) {
          this.transactions = res.data.content;
          this.currentPage = res.data.pageNumber;
          this.totalElements = res.data.totalElements;
          this.totalPages = res.data.totalPages;
          this.isLastPage = res.data.last;
        }
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadTransactions();
  }

  onPageSizeChange(): void {
    this.currentPage = 0;
    this.loadTransactions();
  }
}
