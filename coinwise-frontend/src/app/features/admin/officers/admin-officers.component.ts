import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { OfficerService } from '../../../core/services/officer.service';
import { UserResponse } from '../../../core/models/api.models';

@Component({
  selector: 'app-admin-officers',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, DatePipe],
  template: `
    <div class="officers-mgmt-page">
      <div class="page-header">
        <div>
          <h2>Bank Officer Management</h2>
          <p class="subtitle">Super Admin control center to provision and search Bank Officer credentials.</p>
        </div>
        <button class="btn btn-primary" (click)="openCreateModal()">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="8.5" cy="7" r="4"/>
            <line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/>
          </svg>
          <span>Provision Bank Officer</span>
        </button>
      </div>

      <div *ngIf="pageAlertMessage" class="alert alert-success">
        {{ pageAlertMessage }}
      </div>

      <!-- Bank Officers Table Card with Interactive Live Search Bar -->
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
                placeholder="Realtime search by username or email..." 
                [(ngModel)]="searchQuery" 
                (ngModelChange)="onSearchChange($event)">
              <button *ngIf="searchQuery" class="clear-btn" (click)="clearSearch()">✕</button>
            </div>
            <span *ngIf="searching" class="search-indicator">Searching DB...</span>
          </div>

          <div class="record-count">
            Total Officers Found: <strong>{{ officers.length }}</strong>
          </div>
        </div>

        <div *ngIf="loading" class="state-msg">Loading bank officers from database...</div>
        <div *ngIf="!loading && officers.length === 0" class="state-msg">
          <span *ngIf="searchQuery">No bank officers found matching "<strong>{{ searchQuery }}</strong>".</span>
          <span *ngIf="!searchQuery">No bank officers provisioned yet.</span>
        </div>

        <div *ngIf="!loading && officers.length > 0" class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>User ID</th>
                <th>Username</th>
                <th>Email Address</th>
                <th>Role</th>
                <th>Status</th>
                <th>Created At</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let off of officers">
                <td class="font-mono">#{{ off.userId }}</td>
                <td><strong>{{ off.username }}</strong></td>
                <td>{{ off.email }}</td>
                <td><span class="badge badge-neutral">{{ off.role }}</span></td>
                <td><span class="badge badge-success">{{ off.status }}</span></td>
                <td>{{ off.createdAt | date:'medium' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Modal: Create Bank Officer -->
      <div class="modal-backdrop" *ngIf="showCreateModal">
        <div class="modal-card">
          <div class="modal-header">
            <h3>Provision Bank Officer</h3>
            <button class="close-btn" (click)="closeModal()">✕</button>
          </div>

          <form [formGroup]="officerForm" (ngSubmit)="onCreateOfficerSubmit()">
            <div class="modal-body">
              <!-- Error message displayed INSIDE the dialog box -->
              <div *ngIf="modalErrorMessage" class="modal-alert-danger">
                {{ modalErrorMessage }}
              </div>

              <div class="form-group">
                <label for="officerUsername">Username</label>
                <input 
                  id="officerUsername" 
                  type="text" 
                  class="form-control"
                  [class.is-invalid]="f['username'].invalid && (f['username'].dirty || f['username'].touched || submitted)"
                  formControlName="username" 
                  placeholder="e.g. officer3">
                <div *ngIf="f['username'].errors && (f['username'].dirty || f['username'].touched || submitted)" class="error-message">
                  <span *ngIf="f['username'].errors['required']">Username is required.</span>
                  <span *ngIf="f['username'].errors['minlength']">Must be at least 3 characters.</span>
                </div>
              </div>

              <div class="form-group">
                <label for="officerEmail">Email Address</label>
                <input 
                  id="officerEmail" 
                  type="email" 
                  class="form-control"
                  [class.is-invalid]="f['email'].invalid && (f['email'].dirty || f['email'].touched || submitted)"
                  formControlName="email" 
                  placeholder="e.g. officer3&#64;coinwise.com">
                <div *ngIf="f['email'].errors && (f['email'].dirty || f['email'].touched || submitted)" class="error-message">
                  <span *ngIf="f['email'].errors['required']">Email is required.</span>
                  <span *ngIf="f['email'].errors['email']">Must be a valid email address.</span>
                </div>
              </div>

              <div class="form-group">
                <label for="officerPassword">Initial Password</label>
                <input 
                  id="officerPassword" 
                  type="password" 
                  class="form-control"
                  [class.is-invalid]="f['password'].invalid && (f['password'].dirty || f['password'].touched || submitted)"
                  formControlName="password" 
                  placeholder="Minimum 6 characters">
                <div *ngIf="f['password'].errors && (f['password'].dirty || f['password'].touched || submitted)" class="error-message">
                  <span *ngIf="f['password'].errors['required']">Password is required.</span>
                  <span *ngIf="f['password'].errors['minlength']">Must be at least 6 characters.</span>
                </div>
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" (click)="closeModal()" [disabled]="submitting">Cancel</button>
              <button type="submit" class="btn btn-primary" [disabled]="submitting">
                <span>{{ submitting ? 'Provisioning...' : 'Provision Officer' }}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .officers-mgmt-page { display: flex; flex-direction: column; gap: 24px; }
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
            width: 320px;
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
    .state-msg { padding: 40px; text-align: center; color: var(--color-text-secondary); }

    .alert-success {
      background: var(--color-success-bg);
      color: var(--color-success);
      border: 1px solid rgba(35, 132, 91, 0.2);
      padding: 12px 16px;
      border-radius: var(--radius-sm);
      font-size: 14px;
    }

    /* Modal Backdrop & Dialog Box */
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
      max-width: 480px;
      box-shadow: var(--shadow-lg);
      overflow: hidden;

      .modal-header {
        padding: 18px 24px;
        border-bottom: 1px solid var(--color-border);
        display: flex;
        justify-content: space-between;
        align-items: center;
        h3 { font-size: 17px; font-weight: 700; color: var(--color-text-main); }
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
  `]
})
export class AdminOfficersComponent implements OnInit, OnDestroy {
  officers: UserResponse[] = [];
  loading = false;
  searching = false;
  searchQuery = '';
  private searchSubject = new Subject<string>();
  private searchSub?: Subscription;

  showCreateModal = false;
  submitting = false;
  submitted = false;
  modalErrorMessage = '';
  pageAlertMessage = '';

  officerForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    private officerService: OfficerService
  ) {
    this.officerForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(100)]]
    });
  }

  ngOnInit(): void {
    this.loadOfficers();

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

  get f() { return this.officerForm.controls; }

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
    this.officerService.getAllOfficers(query).subscribe({
      next: (res) => {
        this.loading = false;
        this.searching = false;
        if (res.success && Array.isArray(res.data)) {
          this.officers = res.data;
        } else {
          this.officers = [];
        }
      },
      error: () => {
        this.loading = false;
        this.searching = false;
        this.officers = [];
      }
    });
  }

  loadOfficers(): void {
    this.executeSearch(this.searchQuery);
  }

  openCreateModal(): void {
    this.officerForm.reset();
    this.submitted = false;
    this.modalErrorMessage = '';
    this.showCreateModal = true;
  }

  closeModal(): void {
    this.showCreateModal = false;
    this.modalErrorMessage = '';
  }

  onCreateOfficerSubmit(): void {
    this.submitted = true;
    this.modalErrorMessage = '';

    if (this.officerForm.invalid) return;

    this.submitting = true;
    this.officerService.createOfficer(this.officerForm.value).subscribe({
      next: (res) => {
        this.submitting = false;
        this.closeModal();
        this.pageAlertMessage = `Bank Officer '${res.data.username}' provisioned successfully!`;
        this.loadOfficers();
      },
      error: (err) => {
        this.submitting = false;
        this.modalErrorMessage = err.error?.message || 'Failed to create Bank Officer. Please check credentials.';
      }
    });
  }
}
