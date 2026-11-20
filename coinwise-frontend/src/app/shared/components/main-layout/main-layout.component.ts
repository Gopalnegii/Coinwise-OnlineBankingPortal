import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { AuthResponse } from '../../../core/models/api.models';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="layout-container">
      <!-- Dark Sidebar (Emerald & Charcoal) -->
      <aside class="sidebar">
        <div class="sidebar-header">
          <div class="brand">
            <div class="brand-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v4M12 14v4M16 14v4"/>
              </svg>
            </div>
            <div class="brand-text">
              <span class="brand-title">COINWISE</span>
              <span class="brand-portal">PORTAL</span>
            </div>
          </div>
        </div>

        <nav class="nav-menu">
          <!-- Role: CUSTOMER Links -->
          <ng-container *ngIf="user?.role === 'CUSTOMER'">
            <div class="nav-section-title">BANKING</div>
            <a routerLink="/customer/dashboard" routerLinkActive="active" class="nav-item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
                <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
              </svg>
              <span>Dashboard</span>
            </a>
            <a routerLink="/customer/transfer" routerLinkActive="active" class="nav-item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M17 1l4 4-4 4M3 11V9a4 4 0 014-4h14M7 23l-4-4 4-4M21 13v2a4 4 0 01-4 4H3"/>
              </svg>
              <span>Transfer Funds</span>
            </a>
            <a routerLink="/customer/transactions" routerLinkActive="active" class="nav-item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/>
                <line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
              </svg>
              <span>Transactions</span>
            </a>
            <a routerLink="/customer/profile" routerLinkActive="active" class="nav-item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/>
              </svg>
              <span>My Profile</span>
            </a>
          </ng-container>

          <!-- Role: BANK_OFFICER Links -->
          <ng-container *ngIf="user?.role === 'BANK_OFFICER'">
            <div class="nav-section-title">OPERATIONS</div>
            <a routerLink="/officer/dashboard" routerLinkActive="active" class="nav-item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
                <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
              </svg>
              <span>Dashboard</span>
            </a>
            <a routerLink="/officer/customers" routerLinkActive="active" class="nav-item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/>
                <path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/>
              </svg>
              <span>Customers</span>
            </a>
            <a routerLink="/officer/transactions" routerLinkActive="active" class="nav-item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>
              </svg>
              <span>All Transactions</span>
            </a>
          </ng-container>

          <!-- Role: SUPER_ADMIN Links -->
          <ng-container *ngIf="user?.role === 'SUPER_ADMIN'">
            <div class="nav-section-title">ADMINISTRATION</div>
            <a routerLink="/admin/dashboard" routerLinkActive="active" class="nav-item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
                <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
              </svg>
              <span>Admin Overview</span>
            </a>
            <a routerLink="/admin/officers" routerLinkActive="active" class="nav-item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="8.5" cy="7" r="4"/>
                <line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/>
              </svg>
              <span>Bank Officers</span>
            </a>
            <a routerLink="/admin/transactions" routerLinkActive="active" class="nav-item">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>
              </svg>
              <span>Transaction Audit</span>
            </a>
          </ng-container>
        </nav>

        <div class="sidebar-footer">
          <button class="nav-item btn-logout" (click)="onLogout()">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>
            </svg>
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      <!-- Main Content Area -->
      <div class="main-wrapper">
        <header class="top-header">
          <div class="header-left">
            <span class="role-badge">{{ user?.role?.replace('_', ' ') }}</span>
          </div>

          <div class="header-right">
            <div class="user-profile">
              <div class="avatar">
                {{ user?.username?.substring(0, 2)?.toUpperCase() }}
              </div>
              <div class="user-info">
                <span class="username">{{ user?.username }}</span>
                <span class="email">{{ user?.email }}</span>
              </div>
            </div>
          </div>
        </header>

        <main class="page-content">
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>
  `,
  styles: [`
    .layout-container {
      display: flex;
      min-height: 100vh;
      background-color: var(--color-bg-main);
    }

    /* Dark Charcoal Sidebar (#172923) */
    .sidebar {
      width: var(--sidebar-width);
      background-color: var(--color-sidebar);
      color: #E3EAE5;
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
      border-right: 1px solid rgba(255, 255, 255, 0.05);

      .sidebar-header {
        height: var(--header-height);
        display: flex;
        align-items: center;
        padding: 0 24px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);

        .brand {
          display: flex;
          align-items: center;
          gap: 12px;

          .brand-icon {
            width: 36px;
            height: 36px;
            background: var(--color-primary);
            border-radius: var(--radius-sm);
            display: flex;
            align-items: center;
            justify-content: center;
            color: #FFFFFF;
          }

          .brand-text {
            display: flex;
            flex-direction: column;

            .brand-title {
              font-size: 16px;
              font-weight: 700;
              letter-spacing: 1px;
              color: #FFFFFF;
              line-height: 1.1;
            }

            .brand-portal {
              font-size: 10px;
              font-weight: 600;
              color: var(--color-accent);
              letter-spacing: 1.5px;
            }
          }
        }
      }

      .nav-menu {
        flex: 1;
        padding: 24px 16px;
        display: flex;
        flex-direction: column;
        gap: 6px;

        .nav-section-title {
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 1.2px;
          color: rgba(227, 234, 229, 0.4);
          padding: 8px 12px 4px;
        }

        .nav-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 14px;
          border-radius: var(--radius-sm);
          color: #A0B2A6;
          font-weight: 500;
          font-size: 14px;
          transition: all 0.15s ease;

          &:hover {
            background-color: var(--color-sidebar-hover);
            color: #FFFFFF;
          }

          &.active {
            background-color: var(--color-primary);
            color: #FFFFFF;
            font-weight: 600;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
          }
        }
      }

      .sidebar-footer {
        padding: 16px;
        border-top: 1px solid rgba(255, 255, 255, 0.08);

        .btn-logout {
          width: 100%;
          border: none;
          background: none;
          cursor: pointer;
          color: #E3A0A0;

          &:hover {
            background-color: rgba(198, 83, 83, 0.15);
            color: #FFB5B5;
          }
        }
      }
    }

    /* Main Content */
    .main-wrapper {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow-x: hidden;

      .top-header {
        height: var(--header-height);
        background: #FFFFFF;
        border-bottom: 1px solid var(--color-border);
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 32px;

        .role-badge {
          background: var(--color-primary-light);
          color: var(--color-primary);
          padding: 4px 12px;
          border-radius: var(--radius-full);
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.5px;
        }

        .user-profile {
          display: flex;
          align-items: center;
          gap: 12px;

          .avatar {
            width: 38px;
            height: 38px;
            background: var(--color-accent-subtle);
            border: 1px solid var(--color-border);
            color: var(--color-primary);
            border-radius: var(--radius-full);
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 700;
            font-size: 13px;
          }

          .user-info {
            display: flex;
            flex-direction: column;

            .username {
              font-size: 14px;
              font-weight: 600;
              color: var(--color-text-main);
              line-height: 1.2;
            }

            .email {
              font-size: 12px;
              color: var(--color-text-secondary);
            }
          }
        }
      }

      .page-content {
        flex: 1;
        padding: 32px;
      }
    }

    @media (max-width: 768px) {
      .sidebar {
        width: 70px;
        .brand-text, .nav-section-title, .nav-item span, .user-info {
          display: none;
        }
        .sidebar-header, .sidebar-footer {
          padding: 0 10px;
          justify-content: center;
        }
        .nav-item {
          justify-content: center;
        }
      }
      .page-content {
        padding: 16px;
      }
    }
  `]
})
export class MainLayoutComponent implements OnInit {
  user: AuthResponse | null = null;

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.user = this.authService.currentUserValue;
  }

  onLogout(): void {
    this.authService.logout();
    this.router.navigate(['/login'], { replaceUrl: true });
  }
}
