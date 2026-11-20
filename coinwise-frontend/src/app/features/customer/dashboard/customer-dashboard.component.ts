import { Component, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { BankAccountService } from '../../../core/services/bank-account.service';
import { TransactionService } from '../../../core/services/transaction.service';
import { CustomerService } from '../../../core/services/customer.service';
import { AccountResponse, CustomerResponse, TransactionResponse } from '../../../core/models/api.models';

@Component({
  selector: 'app-customer-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, CurrencyPipe, DatePipe],
  template: `
    <div class="dashboard-container">
      <div class="welcome-banner">
        <div>
          <h2>Welcome back, {{ customer?.fullName || 'Customer' }}</h2>
          <p class="subtitle">Here is the latest overview of your Coinwise account.</p>
        </div>
        <a routerLink="/customer/transfer" class="btn btn-primary">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M17 1l4 4-4 4M3 11V9a4 4 0 014-4h14M7 23l-4-4 4-4M21 13v2a4 4 0 01-4 4H3"/>
          </svg>
          <span>Send Money</span>
        </a>
      </div>

      <!-- Financial Balance Card (Inspired by reference aesthetic) -->
      <div class="financial-cards-grid">
        <div class="balance-card">
          <div class="card-top">
            <span class="account-label">PRIMARY CHECKING ACCOUNT</span>
            <span class="badge badge-success">{{ account?.status || 'ACTIVE' }}</span>
          </div>

          <div class="balance-display">
            <span class="currency-symbol">₹</span>
            <span class="balance-amount">{{ account?.balance !== undefined ? (account?.balance | number:'1.2-2') : '---' }}</span>
          </div>

          <div class="card-bottom">
            <div class="account-num-group">
              <span class="label">ACCOUNT NUMBER</span>
              <span class="val">{{ account?.accountNumber || 'Loading...' }}</span>
            </div>
            <div class="status-group">
              <span class="label">CURRENCY</span>
              <span class="val">INR (₹)</span>
            </div>
          </div>
        </div>

        <div class="quick-action-card card">
          <h3>Quick Transfer</h3>
          <p class="text-secondary">Instant account-to-account transfer within Coinwise Banking.</p>
          <div class="quick-actions-body">
            <a routerLink="/customer/transfer" class="action-btn">
              <div class="icon-circle">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 5v14M5 12h14"/>
                </svg>
              </div>
              <span>New Transfer</span>
            </a>
            <a routerLink="/customer/transactions" class="action-btn">
              <div class="icon-circle">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
                </svg>
              </div>
              <span>Statement</span>
            </a>
          </div>
        </div>
      </div>

      <!-- Recent Transactions Section -->
      <div class="card recent-transactions-card">
        <div class="section-header">
          <div>
            <h3>Recent Transactions</h3>
            <p class="text-secondary">Your latest internal transfers and credits</p>
          </div>
          <a routerLink="/customer/transactions" class="view-all-link">View All History →</a>
        </div>

        <div *ngIf="loadingTransactions" class="loading-state">
          Loading transactions...
        </div>

        <div *ngIf="!loadingTransactions && recentTransactions.length === 0" class="empty-state">
          <p>No transactions found for this account yet.</p>
        </div>

        <div *ngIf="!loadingTransactions && recentTransactions.length > 0" class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Date & Time</th>
                <th>Counterparty</th>
                <th>Account</th>
                <th>Description</th>
                <th>Type</th>
                <th style="text-align: right;">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let tx of recentTransactions">
                <td>{{ tx.transactionDate | date:'mediumDate' }} {{ tx.transactionDate | date:'shortTime' }}</td>
                <td>
                  <strong>{{ tx.transactionType === 'DEBIT' ? tx.receiverCustomerName : tx.senderCustomerName }}</strong>
                </td>
                <td>
                  <code>{{ tx.transactionType === 'DEBIT' ? tx.receiverAccountNumber : tx.senderAccountNumber }}</code>
                </td>
                <td class="text-secondary">{{ tx.description || 'Internal transfer' }}</td>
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
      </div>
    </div>
  `,
  styles: [`
    .dashboard-container {
      display: flex;
      flex-direction: column;
      gap: 28px;
    }

    .welcome-banner {
      display: flex;
      justify-content: space-between;
      align-items: center;

      h2 {
        font-size: 24px;
        font-weight: 700;
        color: var(--color-text-main);
      }

      .subtitle {
        color: var(--color-text-secondary);
        font-size: 14px;
      }
    }

    .financial-cards-grid {
      display: grid;
      grid-template-columns: 1.5fr 1fr;
      gap: 24px;
    }

    /* Emerald Gradient Card */
    .balance-card {
      background: linear-gradient(135deg, #245C45 0%, #172923 100%);
      color: #FFFFFF;
      border-radius: var(--radius-lg);
      padding: 28px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      box-shadow: 0 8px 24px rgba(36, 92, 69, 0.25);
      min-height: 200px;

      .card-top {
        display: flex;
        justify-content: space-between;
        align-items: center;

        .account-label {
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 1.5px;
          color: rgba(255, 255, 255, 0.7);
        }
      }

      .balance-display {
        margin: 16px 0;
        display: flex;
        align-items: baseline;
        gap: 6px;

        .currency-symbol {
          font-size: 26px;
          color: var(--color-accent);
          font-weight: 600;
        }

        .balance-amount {
          font-size: 40px;
          font-weight: 700;
          letter-spacing: -0.5px;
        }
      }

      .card-bottom {
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        border-top: 1px solid rgba(255, 255, 255, 0.1);
        padding-top: 14px;

        .label {
          font-size: 10px;
          font-weight: 600;
          color: rgba(255, 255, 255, 0.6);
          display: block;
          margin-bottom: 2px;
          letter-spacing: 1px;
        }

        .val {
          font-size: 14px;
          font-family: monospace;
          letter-spacing: 1px;
        }
      }
    }

    .quick-action-card {
      display: flex;
      flex-direction: column;
      justify-content: center;

      h3 {
        font-size: 17px;
        font-weight: 700;
        margin-bottom: 4px;
      }

      .quick-actions-body {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 16px;
        margin-top: 20px;

        .action-btn {
          border: 1px solid var(--color-border);
          border-radius: var(--radius-sm);
          padding: 16px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
          text-align: center;
          color: var(--color-text-main);
          font-weight: 600;
          font-size: 13px;
          transition: all 0.2s ease;

          .icon-circle {
            width: 40px;
            height: 40px;
            background: var(--color-primary-light);
            color: var(--color-primary);
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
          }

          &:hover {
            border-color: var(--color-accent);
            background: var(--color-accent-subtle);
          }
        }
      }
    }

    .recent-transactions-card {
      .section-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 20px;

        h3 {
          font-size: 17px;
          font-weight: 700;
        }

        .view-all-link {
          font-size: 13px;
          font-weight: 600;
          color: var(--color-primary);
        }
      }
    }

    .text-success { color: var(--color-success); }
    .text-danger { color: var(--color-danger); }
    .text-secondary { color: var(--color-text-secondary); font-size: 13px; }

    .loading-state, .empty-state {
      padding: 30px;
      text-align: center;
      color: var(--color-text-secondary);
    }

    @media (max-width: 900px) {
      .financial-cards-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class CustomerDashboardComponent implements OnInit {
  customer: CustomerResponse | null = null;
  account: AccountResponse | null = null;
  recentTransactions: TransactionResponse[] = [];
  loadingTransactions = false;

  constructor(
    private customerService: CustomerService,
    private bankAccountService: BankAccountService,
    private transactionService: TransactionService
  ) {}

  ngOnInit(): void {
    this.loadProfile();
    this.loadAccount();
    this.loadRecentTransactions();
  }

  loadProfile(): void {
    this.customerService.getMyProfile().subscribe({
      next: (res) => {
        if (res.success) {
          this.customer = res.data;
        }
      }
    });
  }

  loadAccount(): void {
    this.bankAccountService.getMyAccount().subscribe({
      next: (res) => {
        if (res.success) {
          this.account = res.data;
        }
      }
    });
  }

  loadRecentTransactions(): void {
    this.loadingTransactions = true;
    this.transactionService.getMyTransactions(0, 5).subscribe({
      next: (res) => {
        this.loadingTransactions = false;
        if (res.success && res.data) {
          this.recentTransactions = res.data.content;
        }
      },
      error: () => {
        this.loadingTransactions = false;
      }
    });
  }
}
