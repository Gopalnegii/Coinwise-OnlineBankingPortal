import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { CustomerService } from '../../../core/services/customer.service';
import { TransactionService } from '../../../core/services/transaction.service';
import { TransactionResponse } from '../../../core/models/api.models';

@Component({
  selector: 'app-officer-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, DatePipe, DecimalPipe],
  template: `
    <div class="officer-dashboard">
      <div class="page-header">
        <div>
          <h2>Branch Officer Operations</h2>
          <p class="subtitle">Customer onboarding, account lifecycle management and transaction monitoring.</p>
        </div>
        <div class="header-actions">
          <a routerLink="/officer/customers" class="btn btn-primary">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="8.5" cy="7" r="4"/>
              <line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/>
            </svg>
            <span>Onboard Customer</span>
          </a>
        </div>
      </div>

      <!-- Quick Metrics Grid -->
      <div class="metrics-grid">
        <div class="card metric-card">
          <div class="metric-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="label">REGISTERED CUSTOMERS</span>
            <span class="val">{{ customerCount !== null ? customerCount : '...' }}</span>
          </div>
        </div>

        <div class="card metric-card">
          <div class="metric-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="label">TOTAL TRANSACTIONS</span>
            <span class="val">{{ transactionCount !== null ? transactionCount : '...' }}</span>
          </div>
        </div>

        <div class="card metric-card">
          <div class="metric-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="label">SYSTEM STATUS</span>
            <span class="val text-success">ONLINE</span>
          </div>
        </div>
      </div>

      <!-- Real-time Portal Transaction Monitor -->
      <div class="card table-card">
        <div class="card-header">
          <div>
            <h3>Recent Portal Transactions</h3>
            <p class="subtitle">Latest fund transfers processed across all branches</p>
          </div>
          <a routerLink="/officer/transactions" class="view-all-link">View All Audits →</a>
        </div>

        <div *ngIf="loading" class="state-msg">Loading transactions...</div>
        <div *ngIf="!loading && recentTransactions.length === 0" class="state-msg">No transactions recorded yet.</div>

        <div *ngIf="!loading && recentTransactions.length > 0" class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Tx ID</th>
                <th>Date & Time</th>
                <th>Sender Customer</th>
                <th>Sender Account</th>
                <th>Receiver Customer</th>
                <th>Receiver Account</th>
                <th style="text-align: right;">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let tx of recentTransactions">
                <td class="font-mono">#{{ tx.transactionId }}</td>
                <td>{{ tx.transactionDate | date:'mediumDate' }} {{ tx.transactionDate | date:'shortTime' }}</td>
                <td><strong>{{ tx.senderCustomerName }}</strong></td>
                <td class="font-mono">{{ tx.senderAccountNumber }}</td>
                <td><strong>{{ tx.receiverCustomerName }}</strong></td>
                <td class="font-mono">{{ tx.receiverAccountNumber }}</td>
                <td style="text-align: right; font-weight: 700; color: var(--color-primary);">
                  ₹{{ tx.amount | number:'1.2-2' }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .officer-dashboard {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;

      h2 { font-size: 22px; font-weight: 700; color: var(--color-text-main); }
      .subtitle { color: var(--color-text-secondary); font-size: 13px; }
    }

    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 20px;

      .metric-card {
        display: flex;
        align-items: center;
        gap: 16px;
        padding: 20px;

        .metric-icon {
          width: 50px;
          height: 50px;
          background: var(--color-primary-light);
          color: var(--color-primary);
          border-radius: var(--radius-sm);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .metric-content {
          display: flex;
          flex-direction: column;

          .label {
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 0.5px;
            color: var(--color-text-secondary);
          }

          .val {
            font-size: 24px;
            font-weight: 700;
            color: var(--color-text-main);
          }
        }
      }
    }

    .table-card {
      padding: 0;
      overflow: hidden;

      .card-header {
        padding: 20px 24px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-bottom: 1px solid var(--color-border);

        h3 { font-size: 17px; font-weight: 700; }
        .subtitle { color: var(--color-text-secondary); font-size: 13px; }
        .view-all-link { font-size: 13px; font-weight: 600; color: var(--color-primary); }
      }
    }

    .font-mono { font-family: monospace; }
    .text-success { color: var(--color-success); }
    .state-msg { padding: 30px; text-align: center; color: var(--color-text-secondary); }

    @media (max-width: 900px) {
      .metrics-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class OfficerDashboardComponent implements OnInit {
  customerCount: number | null = null;
  transactionCount: number | null = null;
  recentTransactions: TransactionResponse[] = [];
  loading = false;

  constructor(
    private customerService: CustomerService,
    private transactionService: TransactionService
  ) {}

  ngOnInit(): void {
    this.loadOverview();
  }

  loadOverview(): void {
    this.loading = true;
    this.customerService.getAllCustomers().subscribe({
      next: (res) => {
        if (res.success && Array.isArray(res.data)) {
          this.customerCount = res.data.length;
        }
      }
    });

    this.transactionService.getAllTransactions(0, 6).subscribe({
      next: (res) => {
        this.loading = false;
        if (res.success && res.data && Array.isArray(res.data.content)) {
          this.transactionCount = res.data.totalElements;
          this.recentTransactions = res.data.content;
        } else {
          this.recentTransactions = [];
        }
      },
      error: () => {
        this.loading = false;
        this.recentTransactions = [];
      }
    });
  }
}
