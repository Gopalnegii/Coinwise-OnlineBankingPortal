import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { OfficerService } from '../../../core/services/officer.service';
import { TransactionService } from '../../../core/services/transaction.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, DatePipe, DecimalPipe],
  template: `
    <div class="admin-dashboard">
      <div class="page-header">
        <div>
          <h2>System Administration Portal</h2>
          <p class="subtitle">High-level control of Bank Officer provisioning, system health, and transaction audit logs.</p>
        </div>
      </div>

      <!-- Quick Metrics Grid -->
      <div class="metrics-grid">
        <div class="card metric-card">
          <div class="metric-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="8.5" cy="7" r="4"/>
              <line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="label">ACTIVE BANK OFFICERS</span>
            <span class="val">{{ officerCount !== null ? officerCount : '...' }}</span>
          </div>
        </div>

        <div class="card metric-card">
          <div class="metric-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="label">AUDITED TRANSACTIONS</span>
            <span class="val">{{ transactionCount !== null ? transactionCount : '...' }}</span>
          </div>
        </div>

        <div class="card metric-card">
          <div class="metric-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="2" y="2" width="20" height="8" rx="2" ry="2"/>
              <rect x="2" y="14" width="20" height="8" rx="2" ry="2"/>
              <line x1="6" y1="6" x2="6.01" y2="6"/>
              <line x1="6" y1="18" x2="6.01" y2="18"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="label">ORACLE 11g DATABASE</span>
            <span class="val text-success">CONNECTED</span>
          </div>
        </div>
      </div>

      <!-- Quick Action Modules -->
      <div class="admin-modules-grid">
        <div class="card module-card">
          <h3>Bank Officer Management</h3>
          <p class="text-secondary">Provision, search, and manage credentials for Bank Officers.</p>
          <div class="module-action">
            <a routerLink="/admin/officers" class="btn btn-primary">Manage Bank Officers →</a>
          </div>
        </div>

        <div class="card module-card">
          <h3>Transaction Audit Log</h3>
          <p class="text-secondary">Audit all internal fund transfers across accounts in the database.</p>
          <div class="module-action">
            <a routerLink="/admin/transactions" class="btn btn-secondary">Open Audit Log →</a>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .admin-dashboard { display: flex; flex-direction: column; gap: 24px; }
    .page-header h2 { font-size: 22px; font-weight: 700; color: var(--color-text-main); }
    .subtitle { color: var(--color-text-secondary); font-size: 13px; }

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

          .label { font-size: 11px; font-weight: 700; letter-spacing: 0.5px; color: var(--color-text-secondary); }
          .val { font-size: 24px; font-weight: 700; color: var(--color-text-main); }
        }
      }
    }

    .admin-modules-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;

      .module-card {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        min-height: 160px;

        h3 { font-size: 17px; font-weight: 700; margin-bottom: 6px; }
        .module-action { margin-top: 20px; }
      }
    }

    .text-success { color: var(--color-success); }
    .text-secondary { color: var(--color-text-secondary); font-size: 13px; }

    @media (max-width: 900px) {
      .metrics-grid, .admin-modules-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class AdminDashboardComponent implements OnInit {
  officerCount: number | null = null;
  transactionCount: number | null = null;

  constructor(
    private officerService: OfficerService,
    private transactionService: TransactionService
  ) {}

  ngOnInit(): void {
    this.officerService.getAllOfficers().subscribe({
      next: (res) => {
        if (res.success && Array.isArray(res.data)) {
          this.officerCount = res.data.length;
        }
      }
    });

    this.transactionService.getAllTransactions(0, 1).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.transactionCount = res.data.totalElements;
        }
      }
    });
  }
}
