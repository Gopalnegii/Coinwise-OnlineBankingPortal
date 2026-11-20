import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TransactionService } from '../../../core/services/transaction.service';
import { TransactionResponse } from '../../../core/models/api.models';

@Component({
  selector: 'app-officer-transactions',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, DecimalPipe],
  template: `
    <div class="transactions-audit-page">
      <div class="page-header">
        <div>
          <h2>Portal Transactions Audit</h2>
          <p class="subtitle">Complete administrative view of all completed fund transfers across the system.</p>
        </div>
      </div>

      <div class="card table-card">
        <div class="toolbar">
          <div class="record-count">
            Total Completed Transfers: <strong>{{ totalElements }}</strong>
          </div>
          <div class="page-size-selector">
            <label>SHOW:</label>
            <select [(ngModel)]="pageSize" (change)="onPageSizeChange()" class="select-control">
              <option [value]="10">10</option>
              <option [value]="25">25</option>
              <option [value]="50">50</option>
            </select>
          </div>
        </div>

        <div *ngIf="loading" class="state-msg">Loading audit records...</div>
        <div *ngIf="!loading && transactions.length === 0" class="state-msg">No transactions recorded.</div>

        <div *ngIf="!loading && transactions.length > 0" class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Tx ID</th>
                <th>Timestamp</th>
                <th>Sender Name</th>
                <th>Sender Account</th>
                <th>Receiver Name</th>
                <th>Receiver Account</th>
                <th>Description</th>
                <th style="text-align: right;">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let tx of transactions">
                <td class="font-mono">#{{ tx.transactionId }}</td>
                <td>{{ tx.transactionDate | date:'mediumDate' }} {{ tx.transactionDate | date:'mediumTime' }}</td>
                <td><strong>{{ tx.senderCustomerName }}</strong></td>
                <td class="font-mono">{{ tx.senderAccountNumber }}</td>
                <td><strong>{{ tx.receiverCustomerName }}</strong></td>
                <td class="font-mono">{{ tx.receiverAccountNumber }}</td>
                <td class="text-secondary">{{ tx.description || 'Internal transfer' }}</td>
                <td style="text-align: right; font-weight: 700; color: var(--color-primary);">
                  ₹{{ tx.amount | number:'1.2-2' }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Pagination -->
        <div class="pagination-footer" *ngIf="totalPages > 1">
          <button class="btn btn-secondary btn-sm" [disabled]="currentPage === 0" (click)="onPageChange(currentPage - 1)">
            ← Previous
          </button>
          <span class="page-info">Page {{ currentPage + 1 }} of {{ totalPages }}</span>
          <button class="btn btn-secondary btn-sm" [disabled]="isLastPage" (click)="onPageChange(currentPage + 1)">
            Next →
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .transactions-audit-page { display: flex; flex-direction: column; gap: 20px; }
    .page-header h2 { font-size: 22px; font-weight: 700; color: var(--color-text-main); }
    .subtitle { color: var(--color-text-secondary); font-size: 13px; }

    .table-card { padding: 0; overflow: hidden; }
    .toolbar {
      padding: 16px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid var(--color-border);
      background-color: #fafcfb;

      .record-count { font-size: 13px; color: var(--color-text-secondary); }
      .page-size-selector {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 12px;
        font-weight: 700;
        color: var(--color-text-secondary);

        .select-control {
          padding: 6px 12px;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          background: #FFFFFF;
        }
      }
    }

    .font-mono { font-family: monospace; }
    .text-secondary { color: var(--color-text-secondary); }
    .state-msg { padding: 40px; text-align: center; color: var(--color-text-secondary); }

    .pagination-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 14px 20px;
      border-top: 1px solid var(--color-border);
      background-color: #fafcfb;

      .btn-sm { padding: 6px 14px; font-size: 13px; }
      .page-info { font-size: 13px; color: var(--color-text-secondary); }
    }
  `]
})
export class OfficerTransactionsComponent implements OnInit {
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
    this.transactionService.getAllTransactions(this.currentPage, this.pageSize).subscribe({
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
      error: () => { this.loading = false; }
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
