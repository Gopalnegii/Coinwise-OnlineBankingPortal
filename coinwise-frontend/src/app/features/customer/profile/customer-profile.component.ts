import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CustomerService } from '../../../core/services/customer.service';
import { CustomerResponse } from '../../../core/models/api.models';

@Component({
  selector: 'app-customer-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DatePipe],
  template: `
    <div class="profile-container">
      <div class="page-header">
        <h2>My Profile</h2>
        <p class="subtitle">View and update your personal contact information.</p>
      </div>

      <div *ngIf="successMessage" class="alert alert-success">
        {{ successMessage }}
      </div>
      <div *ngIf="errorMessage" class="alert alert-danger">
        {{ errorMessage }}
      </div>

      <div class="profile-grid">
        <!-- Profile Form Card -->
        <div class="card">
          <div class="card-header">
            <h3>Personal Information</h3>
            <span class="badge badge-neutral">CUSTOMER</span>
          </div>

          <form [formGroup]="profileForm" (ngSubmit)="onSubmit()">
            <div class="form-group">
              <label>Username (System Immutable)</label>
              <input type="text" class="form-control disabled-input" [value]="profile?.username" disabled>
            </div>

            <div class="form-group">
              <label>Email Address (System Immutable)</label>
              <input type="email" class="form-control disabled-input" [value]="profile?.email" disabled>
            </div>

            <div class="form-group">
              <label for="fullName">Full Name</label>
              <input 
                id="fullName"
                type="text" 
                class="form-control"
                [class.is-invalid]="f['fullName'].invalid && (f['fullName'].dirty || f['fullName'].touched || submitted)"
                formControlName="fullName">
              <div *ngIf="f['fullName'].errors && (f['fullName'].dirty || f['fullName'].touched || submitted)" class="error-message">
                <span *ngIf="f['fullName'].errors['required']">Full name is required.</span>
                <span *ngIf="f['fullName'].errors['maxlength']">Cannot exceed 100 characters.</span>
              </div>
            </div>

            <div class="form-group">
              <label for="phone">Phone Number</label>
              <input 
                id="phone"
                type="text" 
                class="form-control"
                [class.is-invalid]="f['phone'].invalid && (f['phone'].dirty || f['phone'].touched || submitted)"
                formControlName="phone">
              <div *ngIf="f['phone'].errors && (f['phone'].dirty || f['phone'].touched || submitted)" class="error-message">
                <span *ngIf="f['phone'].errors['required']">Phone is required.</span>
                <span *ngIf="f['phone'].errors['pattern']">Must be between 10 and 15 digits.</span>
              </div>
            </div>

            <div class="form-group">
              <label for="address">Address</label>
              <textarea 
                id="address"
                rows="3"
                class="form-control"
                [class.is-invalid]="f['address'].invalid && (f['address'].dirty || f['address'].touched || submitted)"
                formControlName="address"></textarea>
              <div *ngIf="f['address'].errors && (f['address'].dirty || f['address'].touched || submitted)" class="error-message">
                <span *ngIf="f['address'].errors['required']">Address is required.</span>
                <span *ngIf="f['address'].errors['maxlength']">Cannot exceed 500 characters.</span>
              </div>
            </div>

            <div class="form-actions">
              <button type="submit" class="btn btn-primary" [disabled]="loading || profileForm.invalid">
                <span *ngIf="loading" class="spinner"></span>
                <span>{{ loading ? 'Saving Changes...' : 'Save Profile' }}</span>
              </button>
            </div>
          </form>
        </div>

        <!-- Account Metadata Summary -->
        <div class="account-summary-col">
          <div class="card meta-card">
            <h4>Account Status</h4>
            <div class="meta-row">
              <span class="label">Date of Birth</span>
              <span class="val">{{ profile?.dateOfBirth | date:'longDate' }}</span>
            </div>
            <div class="meta-row">
              <span class="label">Registered On</span>
              <span class="val">{{ profile?.createdAt | date:'mediumDate' }}</span>
            </div>
            <div class="meta-row">
              <span class="label">Customer ID</span>
              <span class="val font-mono">#{{ profile?.customerId }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .profile-container {
      max-width: 900px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .page-header {
      h2 { font-size: 22px; font-weight: 700; color: var(--color-text-main); }
      .subtitle { color: var(--color-text-secondary); font-size: 13px; }
    }

    .profile-grid {
      display: grid;
      grid-template-columns: 1.6fr 1fr;
      gap: 24px;
    }

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24px;

      h3 { font-size: 17px; font-weight: 700; }
    }

    .disabled-input {
      background-color: var(--color-bg-main);
      color: var(--color-text-secondary);
      cursor: not-allowed;
    }

    .form-actions {
      display: flex;
      justify-content: flex-end;
      margin-top: 10px;
    }

    .alert-success {
      background: var(--color-success-bg);
      border: 1px solid rgba(35, 132, 91, 0.2);
      color: var(--color-success);
      padding: 12px 14px;
      border-radius: var(--radius-sm);
      font-size: 13px;
    }

    .alert-danger {
      background: var(--color-danger-bg);
      border: 1px solid rgba(198, 83, 83, 0.2);
      color: var(--color-danger);
      padding: 12px 14px;
      border-radius: var(--radius-sm);
      font-size: 13px;
    }

    .meta-card {
      h4 { font-size: 15px; font-weight: 700; margin-bottom: 16px; }

      .meta-row {
        display: flex;
        justify-content: space-between;
        padding: 10px 0;
        border-bottom: 1px solid var(--color-border);
        font-size: 13px;

        .label { color: var(--color-text-secondary); }
        .val { font-weight: 600; }
      }
    }

    .font-mono { font-family: monospace; }

    .spinner {
      width: 14px;
      height: 14px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-top-color: #ffffff;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin { to { transform: rotate(360deg); } }

    @media (max-width: 800px) {
      .profile-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class CustomerProfileComponent implements OnInit {
  profileForm: FormGroup;
  profile: CustomerResponse | null = null;
  loading = false;
  submitted = false;
  successMessage = '';
  errorMessage = '';

  constructor(
    private fb: FormBuilder,
    private customerService: CustomerService
  ) {
    this.profileForm = this.fb.group({
      fullName: ['', [Validators.required, Validators.maxLength(100)]],
      phone: ['', [Validators.required, Validators.pattern('^[0-9]{10,15}$')]],
      address: ['', [Validators.required, Validators.maxLength(500)]]
    });
  }

  ngOnInit(): void {
    this.loadProfile();
  }

  get f() {
    return this.profileForm.controls;
  }

  loadProfile(): void {
    this.customerService.getMyProfile().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.profile = res.data;
          this.profileForm.patchValue({
            fullName: res.data.fullName,
            phone: res.data.phone,
            address: res.data.address
          });
        }
      }
    });
  }

  onSubmit(): void {
    this.submitted = true;
    this.successMessage = '';
    this.errorMessage = '';

    if (this.profileForm.invalid) {
      return;
    }

    this.loading = true;
    this.customerService.updateMyProfile(this.profileForm.value).subscribe({
      next: (res) => {
        this.loading = false;
        if (res.success && res.data) {
          this.successMessage = 'Your profile was updated successfully.';
          this.profile = res.data;
        }
      },
      error: (err) => {
        this.loading = false;
        if (err.error && err.error.message) {
          this.errorMessage = err.error.message;
        } else {
          this.errorMessage = 'Failed to update profile. Please try again.';
        }
      }
    });
  }
}
