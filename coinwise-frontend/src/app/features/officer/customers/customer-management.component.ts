import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { CustomerService } from '../../../core/services/customer.service';
import { BankAccountService } from '../../../core/services/bank-account.service';
import { CustomerResponse } from '../../../core/models/api.models';

@Component({
  selector: 'app-customer-management',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, DatePipe, DecimalPipe],
  template: `
    <div class="customer-mgmt-page">
      <div class="page-header">
        <div>
          <h2>Customer & Account Registry</h2>
          <p class="subtitle">Search, view, onboard customers and create bank accounts.</p>
        </div>
        <button class="btn btn-primary" (click)="openCreateModal()">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="8.5" cy="7" r="4"/>
            <line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/>
          </svg>
          <span>Onboard New Customer</span>
        </button>
      </div>

      <div *ngIf="alertMessage" class="alert" [ngClass]="alertType === 'success' ? 'alert-success' : 'alert-danger'">
        {{ alertMessage }}
      </div>

      <!-- Customers Table Card with Interactive Live Search Bar -->
      <div class="card table-card">
        <div class="toolbar">
          <div class="search-box">
            <div class="search-input-wrapper">
              <svg class="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input 
                type="text" 
                class="form-control search-input" 
                placeholder="Realtime search by name, email, phone or account..." 
                [(ngModel)]="searchQuery" 
                (ngModelChange)="onSearchChange($event)">
              <button *ngIf="searchQuery" class="clear-btn" (click)="clearSearch()">✕</button>
            </div>
            <span *ngIf="searching" class="search-indicator">Searching DB...</span>
          </div>

          <div class="record-count">
            Total Customers Found: <strong>{{ customers.length }}</strong>
          </div>
        </div>

        <div *ngIf="loading" class="state-msg">Loading customers registry from database...</div>
        <div *ngIf="!loading && customers.length === 0" class="state-msg">
          <span *ngIf="searchQuery">No customers found matching "<strong>{{ searchQuery }}</strong>".</span>
          <span *ngIf="!searchQuery">No customers registered yet.</span>
        </div>

        <div *ngIf="!loading && customers.length > 0" class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Full Name</th>
                <th>Username</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Bank Account</th>
                <th>Balance</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let cust of customers">
                <td class="font-mono">#{{ cust.customerId }}</td>
                <td><strong>{{ cust.fullName }}</strong></td>
                <td>{{ cust.username }}</td>
                <td>{{ cust.email }}</td>
                <td>{{ cust.phone }}</td>
                <td>
                  <span *ngIf="cust.accountNumber" class="font-mono">{{ cust.accountNumber }}</span>
                  <span *ngIf="!cust.accountNumber" class="badge badge-warning">NO ACCOUNT</span>
                </td>
                <td>
                  <span *ngIf="cust.balance !== undefined && cust.balance !== null" class="font-bold">₹{{ cust.balance | number:'1.2-2' }}</span>
                  <span *ngIf="cust.balance === undefined || cust.balance === null" class="text-secondary">-</span>
                </td>
                <td>
                  <button 
                    *ngIf="!cust.accountNumber" 
                    class="btn btn-primary btn-xs" 
                    (click)="openAccountModal(cust)">
                    + Create Account
                  </button>
                  <span *ngIf="cust.accountNumber" class="badge badge-success">{{ cust.accountStatus || 'ACTIVE' }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Modal: Onboard Customer -->
      <div class="modal-backdrop" *ngIf="showCreateModal">
        <div class="modal-card">
          <div class="modal-header">
            <h3>Onboard New Customer</h3>
            <button class="close-btn" (click)="closeModals()">✕</button>
          </div>

          <form [formGroup]="customerForm" (ngSubmit)="onCreateCustomerSubmit()">
            <div class="modal-body">
              <div *ngIf="customerModalError" class="modal-alert-danger">
                {{ customerModalError }}
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label for="username">Username</label>
                  <input id="username" type="text" class="form-control" formControlName="username" placeholder="john.doe">
                  <div *ngIf="cf['username'].invalid && (cf['username'].touched || submittedCustomer)" class="error-message">
                    3-50 characters required.
                  </div>
                </div>
                <div class="form-group">
                  <label for="email">Email</label>
                  <input id="email" type="email" class="form-control" formControlName="email" placeholder="john@email.com">
                  <div *ngIf="cf['email'].invalid && (cf['email'].touched || submittedCustomer)" class="error-message">
                    Valid email required.
                  </div>
                </div>
              </div>

              <div class="form-group">
                <label for="password">Initial Password</label>
                <input id="password" type="password" class="form-control" formControlName="password" placeholder="At least 6 characters">
                <div *ngIf="cf['password'].invalid && (cf['password'].touched || submittedCustomer)" class="error-message">
                  Minimum 6 characters.
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label for="fullName">Full Name</label>
                  <input id="fullName" type="text" class="form-control" formControlName="fullName" placeholder="John Doe">
                  <div *ngIf="cf['fullName'].invalid && (cf['fullName'].touched || submittedCustomer)" class="error-message">
                    Full name is required.
                  </div>
                </div>
                <div class="form-group">
                  <label for="phone">Phone (10-15 digits)</label>
                  <input id="phone" type="text" class="form-control" formControlName="phone" placeholder="9876543210">
                  <div *ngIf="cf['phone'].invalid && (cf['phone'].touched || submittedCustomer)" class="error-message">
                    10 to 15 digits required.
                  </div>
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label for="dateOfBirth">Date of Birth</label>
                  <input id="dateOfBirth" type="date" class="form-control" formControlName="dateOfBirth">
                  <div *ngIf="cf['dateOfBirth'].invalid && (cf['dateOfBirth'].touched || submittedCustomer)" class="error-message">
                    Date of birth in the past required.
                  </div>
                </div>
                <div class="form-group">
                  <label for="address">Address</label>
                  <input id="address" type="text" class="form-control" formControlName="address" placeholder="123 Street, City">
                  <div *ngIf="cf['address'].invalid && (cf['address'].touched || submittedCustomer)" class="error-message">
                    Address is required.
                  </div>
                </div>
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="closeModals()">Cancel</button>
              <button type="submit" class="btn btn-primary" [disabled]="submitting">
                <span>{{ submitting ? 'Onboarding...' : 'Create Customer' }}</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Modal: Create Account -->
      <div class="modal-backdrop" *ngIf="showAccountModal">
        <div class="modal-card">
          <div class="modal-header">
            <h3>Create Bank Account</h3>
            <button class="close-btn" (click)="closeModals()">✕</button>
          </div>

          <form [formGroup]="accountForm" (ngSubmit)="onCreateAccountSubmit()">
            <div class="modal-body">
              <div *ngIf="accountModalError" class="modal-alert-danger">
                {{ accountModalError }}
              </div>

              <p style="margin-bottom: 16px; font-size: 14px;">
                Opening single primary bank account for: <strong>{{ selectedCustomer?.fullName }}</strong>
              </p>

              <div class="form-group">
                <label for="initialDeposit">Initial Deposit Amount (₹)</label>
                <input id="initialDeposit" type="number" step="0.01" class="form-control" formControlName="initialDeposit" placeholder="0.00">
                <div *ngIf="af['initialDeposit'].invalid && (af['initialDeposit'].touched || submittedAccount)" class="error-message">
                  Initial deposit cannot be negative.
                </div>
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="closeModals()">Cancel</button>
              <button type="submit" class="btn btn-primary" [disabled]="submitting">
                <span>{{ submitting ? 'Opening Account...' : 'Open Account' }}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .customer-mgmt-page { display: flex; flex-direction: column; gap: 24px; }
    .page-header { display: flex; justify-content: space-between; align-items: center; }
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

      .search-box {
        display: flex;
        align-items: center;
        gap: 12px;

        .search-input-wrapper {
          position: relative;
          display: flex;
          align-items: center;

          .search-icon {
            position: absolute;
            left: 12px;
            color: var(--color-text-secondary);
            pointer-events: none;
          }

          .search-input {
            width: 340px;
            padding-left: 36px;
            padding-right: 32px;
            height: 38px;
            font-size: 13px;
            border-radius: var(--radius-sm);
            border: 1px solid var(--color-border);
            transition: all 0.2s ease;

            &:focus {
              border-color: var(--color-accent);
              box-shadow: 0 0 0 3px rgba(61, 150, 112, 0.12);
            }
          }

          .clear-btn {
            position: absolute;
            right: 10px;
            background: none;
            border: none;
            color: var(--color-text-secondary);
            cursor: pointer;
            font-size: 12px;
            padding: 4px;
            &:hover { color: var(--color-text-main); }
          }
        }

        .search-indicator {
          font-size: 12px;
          color: var(--color-accent);
          font-weight: 500;
        }
      }

      .record-count { font-size: 13px; color: var(--color-text-secondary); }
    }

    .font-mono { font-family: monospace; }
    .font-bold { font-weight: 700; color: var(--color-primary); }
    .btn-xs { padding: 4px 10px; font-size: 12px; }
    .state-msg { padding: 40px; text-align: center; color: var(--color-text-secondary); }

    .alert {
      padding: 12px 16px;
      border-radius: var(--radius-sm);
      font-size: 14px;
      &.alert-success { background: var(--color-success-bg); color: var(--color-success); border: 1px solid rgba(35, 132, 91, 0.2); }
      &.alert-danger { background: var(--color-danger-bg); color: var(--color-danger); border: 1px solid rgba(198, 83, 83, 0.2); }
    }

    /* Modals */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(23, 41, 35, 0.6);
      backdrop-filter: blur(2px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 20px;
    }

    .modal-card {
      background: #FFFFFF;
      border-radius: var(--radius-md);
      width: 100%;
      max-width: 540px;
      box-shadow: var(--shadow-lg);
      overflow: hidden;

      .modal-header {
        padding: 18px 24px;
        border-bottom: 1px solid var(--color-border);
        display: flex;
        justify-content: space-between;
        align-items: center;
        h3 { font-size: 17px; font-weight: 700; }
        .close-btn { font-size: 18px; color: var(--color-text-secondary); cursor: pointer; }
      }

      .modal-body { padding: 24px; }
      .modal-footer {
        padding: 16px 24px;
        background: #fafcfb;
        border-top: 1px solid var(--color-border);
        display: flex;
        justify-content: flex-end;
        gap: 12px;
      }
    }

    .modal-alert-danger {
      background: var(--color-danger-bg);
      color: var(--color-danger);
      border: 1px solid rgba(198, 83, 83, 0.25);
      padding: 12px 14px;
      border-radius: var(--radius-sm);
      font-size: 13px;
      margin-bottom: 18px;
    }

    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
    }
  `]
})
export class CustomerManagementComponent implements OnInit, OnDestroy {
  customers: CustomerResponse[] = [];
  loading = false;
  searching = false;
  searchQuery = '';
  private searchSubject = new Subject<string>();
  private searchSub?: Subscription;

  showCreateModal = false;
  showAccountModal = false;
  submitting = false;

  customerForm: FormGroup;
  submittedCustomer = false;

  accountForm: FormGroup;
  submittedAccount = false;
  selectedCustomer: CustomerResponse | null = null;

  alertMessage = '';
  alertType: 'success' | 'danger' = 'success';

  customerModalError = '';
  accountModalError = '';

  constructor(
    private fb: FormBuilder,
    private customerService: CustomerService,
    private bankAccountService: BankAccountService
  ) {
    this.customerForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      fullName: ['', [Validators.required, Validators.maxLength(100)]],
      phone: ['', [Validators.required, Validators.pattern('^[0-9]{10,15}$')]],
      address: ['', [Validators.required, Validators.maxLength(500)]],
      dateOfBirth: ['', [Validators.required]]
    });

    this.accountForm = this.fb.group({
      initialDeposit: [0.00, [Validators.required, Validators.min(0)]]
    });
  }

  ngOnInit(): void {
    this.loadCustomers();

    // Debounced realtime search subscription (300ms)
    this.searchSub = this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(query => {
      this.executeSearch(query);
    });
  }

  ngOnDestroy(): void {
    if (this.searchSub) {
      this.searchSub.unsubscribe();
    }
  }

  get cf() { return this.customerForm.controls; }
  get af() { return this.accountForm.controls; }

  onSearchChange(query: string): void {
    this.searching = true;
    this.searchSubject.next(query);
  }

  clearSearch(): void {
    this.searchQuery = '';
    this.executeSearch('');
  }

  executeSearch(query: string): void {
    this.loading = true;
    this.customerService.getAllCustomers(query).subscribe({
      next: (res) => {
        this.loading = false;
        this.searching = false;
        if (res.success && Array.isArray(res.data)) {
          this.customers = res.data;
        } else {
          this.customers = [];
        }
      },
      error: () => {
        this.loading = false;
        this.searching = false;
        this.customers = [];
      }
    });
  }

  loadCustomers(): void {
    this.executeSearch(this.searchQuery);
  }

  openCreateModal(): void {
    this.customerForm.reset();
    this.submittedCustomer = false;
    this.customerModalError = '';
    this.showCreateModal = true;
  }

  openAccountModal(cust: CustomerResponse): void {
    this.selectedCustomer = cust;
    this.accountForm.reset({ initialDeposit: 0.00 });
    this.submittedAccount = false;
    this.accountModalError = '';
    this.showAccountModal = true;
  }

  closeModals(): void {
    this.showCreateModal = false;
    this.showAccountModal = false;
    this.customerModalError = '';
    this.accountModalError = '';
    this.selectedCustomer = null;
  }

  onCreateCustomerSubmit(): void {
    this.submittedCustomer = true;
    this.customerModalError = '';
    if (this.customerForm.invalid) return;

    this.submitting = true;
    this.customerService.createCustomer(this.customerForm.value).subscribe({
      next: (res) => {
        this.submitting = false;
        this.closeModals();
        this.alertType = 'success';
        this.alertMessage = `Customer ${res.data.fullName} registered successfully!`;
        this.loadCustomers();
      },
      error: (err) => {
        this.submitting = false;
        this.customerModalError = err.error?.message || 'Failed to create customer.';
      }
    });
  }

  onCreateAccountSubmit(): void {
    this.submittedAccount = true;
    this.accountModalError = '';
    if (this.accountForm.invalid || !this.selectedCustomer) return;

    this.submitting = true;
    const req = {
      customerId: this.selectedCustomer.customerId,
      initialDeposit: this.accountForm.value.initialDeposit
    };

    this.bankAccountService.createAccount(req).subscribe({
      next: (res) => {
        this.submitting = false;
        this.closeModals();
        this.alertType = 'success';
        this.alertMessage = `Bank account ${res.data.accountNumber} created successfully!`;
        this.loadCustomers();
      },
      error: (err) => {
        this.submitting = false;
        this.accountModalError = err.error?.message || 'Failed to create bank account.';
      }
    });
  }
}
