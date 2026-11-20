import { Routes } from '@angular/router';
import { LoginComponent } from './features/auth/login/login.component';
import { MainLayoutComponent } from './shared/components/main-layout/main-layout.component';
import { authGuard, guestGuard } from './core/guards/auth.guard';

// Customer Components
import { CustomerDashboardComponent } from './features/customer/dashboard/customer-dashboard.component';
import { FundTransferComponent } from './features/customer/transfer/fund-transfer.component';
import { TransactionHistoryComponent } from './features/customer/transactions/transaction-history.component';
import { CustomerProfileComponent } from './features/customer/profile/customer-profile.component';

// Officer Components
import { OfficerDashboardComponent } from './features/officer/dashboard/officer-dashboard.component';
import { CustomerManagementComponent } from './features/officer/customers/customer-management.component';
import { OfficerTransactionsComponent } from './features/officer/transactions/officer-transactions.component';

// Admin Components
import { AdminDashboardComponent } from './features/admin/dashboard/admin-dashboard.component';
import { AdminOfficersComponent } from './features/admin/officers/admin-officers.component';

export const routes: Routes = [
  {
    path: 'login',
    component: LoginComponent,
    canActivate: [guestGuard]
  },
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [authGuard],
    children: [
      // Customer Routes
      {
        path: 'customer/dashboard',
        component: CustomerDashboardComponent,
        canActivate: [authGuard],
        data: { roles: ['CUSTOMER'] }
      },
      {
        path: 'customer/transfer',
        component: FundTransferComponent,
        canActivate: [authGuard],
        data: { roles: ['CUSTOMER'] }
      },
      {
        path: 'customer/transactions',
        component: TransactionHistoryComponent,
        canActivate: [authGuard],
        data: { roles: ['CUSTOMER'] }
      },
      {
        path: 'customer/profile',
        component: CustomerProfileComponent,
        canActivate: [authGuard],
        data: { roles: ['CUSTOMER'] }
      },

      // Bank Officer Routes
      {
        path: 'officer/dashboard',
        component: OfficerDashboardComponent,
        canActivate: [authGuard],
        data: { roles: ['BANK_OFFICER'] }
      },
      {
        path: 'officer/customers',
        component: CustomerManagementComponent,
        canActivate: [authGuard],
        data: { roles: ['BANK_OFFICER'] }
      },
      {
        path: 'officer/transactions',
        component: OfficerTransactionsComponent,
        canActivate: [authGuard],
        data: { roles: ['BANK_OFFICER'] }
      },

      // Super Admin Routes
      {
        path: 'admin/dashboard',
        component: AdminDashboardComponent,
        canActivate: [authGuard],
        data: { roles: ['SUPER_ADMIN'] }
      },
      {
        path: 'admin/officers',
        component: AdminOfficersComponent,
        canActivate: [authGuard],
        data: { roles: ['SUPER_ADMIN'] }
      },
      {
        path: 'admin/transactions',
        component: OfficerTransactionsComponent,
        canActivate: [authGuard],
        data: { roles: ['SUPER_ADMIN'] }
      },

      // Fallback
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'login'
      }
    ]
  },
  {
    path: '**',
    redirectTo: 'login'
  }
];
