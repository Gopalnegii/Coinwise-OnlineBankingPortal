import { Component, OnInit } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { TransferService } from '../../../core/services/transfer.service';
import { BankAccountService } from '../../../core/services/bank-account.service';
import { AccountResponse, TransactionResponse } from '../../../core/models/api.models';

@Component({
  selector: 'app-fund-transfer',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DecimalPipe],
  template: `
    <div class="transfer-container">
      <div class="page-header">
        <h2>Internal Fund Transfer</h2>
        <p class="subtitle">Transfer money securely to any Coinwise bank account instantly.</p>
      </div>

      <div class="transfer-card card">
        <!-- Step 1: Input Form -->
        <div *ngIf="currentStep === 'FORM'">
          <div class="sender-summary-banner">
            <div>
              <span class="label">SENDER ACCOUNT</span>
              <div class="account-num">{{ myAccount?.accountNumber || 'Loading...' }}</div>
            </div>
            <div style="text-align: right;">
              <span class="label">AVAILABLE BALANCE</span>
              <div class="balance">₹{{ myAccount?.balance !== undefined ? (myAccount?.balance | number:'1.2-2') : '---' }}</div>
            </div>
          </div>

          <div *ngIf="errorMessage" class="alert alert-danger">
            {{ errorMessage }}
          </div>

          <form [formGroup]="transferForm" (ngSubmit)="onReview()">
            <div class="form-group">
              <label for="receiverAccountNumber">Receiver Account Number</label>
              <input 
                id="receiverAccountNumber"
                type="text" 
                class="form-control"
                [class.is-invalid]="f['receiverAccountNumber'].invalid && (f['receiverAccountNumber'].dirty || f['receiverAccountNumber'].touched || submitted)"
                formControlName="receiverAccountNumber" 
                placeholder="e.g. CW1000000002"
                maxlength="20">
              <div *ngIf="f['receiverAccountNumber'].errors && (f['receiverAccountNumber'].dirty || f['receiverAccountNumber'].touched || submitted)" class="error-message">
                <span *ngIf="f['receiverAccountNumber'].errors['required']">Receiver account number is required.</span>
                <span *ngIf="f['receiverAccountNumber'].errors['maxlength']">Account number cannot exceed 20 characters.</span>
              </div>
            </div>

            <div class="form-group">
              <label for="amount">Transfer Amount (₹)</label>
              <input 
                id="amount"
                type="number" 
                step="0.01"
                class="form-control"
                [class.is-invalid]="f['amount'].invalid && (f['amount'].dirty || f['amount'].touched || submitted)"
                formControlName="amount" 
                placeholder="0.00">
              <div *ngIf="f['amount'].errors && (f['amount'].dirty || f['amount'].touched || submitted)" class="error-message">
                <span *ngIf="f['amount'].errors['required']">Amount is required.</span>
                <span *ngIf="f['amount'].errors['min']">Amount must be greater than zero (minimum ₹0.01).</span>
              </div>
            </div>

            <div class="form-group">
              <label for="description">Description / Remark (Optional)</label>
              <input 
                id="description"
                type="text" 
                class="form-control"
                [class.is-invalid]="f['description'].invalid && (f['description'].dirty || f['description'].touched || submitted)"
                formControlName="description" 
                placeholder="e.g. Project payment, rent split"
                maxlength="255">
              <div *ngIf="f['description'].errors && (f['description'].dirty || f['description'].touched || submitted)" class="error-message">
                <span *ngIf="f['description'].errors['maxlength']">Description cannot exceed 255 characters.</span>
              </div>
            </div>

            <div class="form-actions">
              <button type="submit" class="btn btn-primary" [disabled]="myAccount?.balance === 0">
                Continue to Review →
              </button>
            </div>
          </form>
        </div>

        <!-- Step 2: Confirmation / Review Screen -->
        <div *ngIf="currentStep === 'CONFIRM'" class="confirmation-step">
          <div class="step-title">
            <h3>Review Transfer Details</h3>
            <p class="subtitle">Please verify the receiver and amount before confirming the transfer.</p>
          </div>

          <div class="review-details-box">
            <div class="review-row">
              <span class="label">From Account</span>
              <span class="val">{{ myAccount?.accountNumber }}</span>
            </div>
            <div class="review-row">
              <span class="label">To Account</span>
              <span class="val font-mono">{{ transferForm.value.receiverAccountNumber }}</span>
            </div>
            <div class="review-row">
              <span class="label">Transfer Amount</span>
              <span class="val amount-val">₹{{ transferForm.value.amount | number:'1.2-2' }}</span>
            </div>
            <div class="review-row" *ngIf="transferForm.value.description">
              <span class="label">Description</span>
              <span class="val">{{ transferForm.value.description }}</span>
            </div>
          </div>

          <div *ngIf="errorMessage" class="alert alert-danger">
            {{ errorMessage }}
          </div>

          <div class="confirm-actions">
            <button type="button" class="btn btn-secondary" (click)="currentStep = 'FORM'" [disabled]="loading">
              ← Edit Details
            </button>
            <button type="button" class="btn btn-primary" (click)="onConfirmTransfer()" [disabled]="loading">
              <span *ngIf="loading" class="spinner"></span>
              <span>{{ loading ? 'Processing Transfer...' : 'Confirm & Send Money' }}</span>
            </button>
          </div>
        </div>

        <!-- Step 3: Success Receipt Screen -->
        <div *ngIf="currentStep === 'RECEIPT'" class="receipt-step">
          <div class="success-icon">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>

          <h3>Transfer Successful!</h3>
          <p class="subtitle">Your internal transfer has been processed and confirmed by the bank.</p>

          <div class="receipt-box">
            <div class="receipt-row">
              <span class="label">Transaction Reference</span>
              <span class="val font-mono">TXN-{{ receipt?.transactionId }}</span>
            </div>
            <div class="receipt-row">
              <span class="label">Amount Transferred</span>
              <span class="val text-success font-bold">₹{{ receipt?.amount | number:'1.2-2' }}</span>
            </div>
            <div class="receipt-row">
              <span class="label">Receiver Account</span>
              <span class="val">{{ receipt?.receiverAccountNumber }} ({{ receipt?.receiverCustomerName }})</span>
            </div>
            <div class="receipt-row">
              <span class="label">Date & Time</span>
              <span class="val">{{ receipt?.transactionDate }}</span>
            </div>
          </div>

          <div class="receipt-actions">
            <button type="button" class="btn btn-secondary" (click)="resetForm()">
              Make Another Transfer
            </button>
            <button type="button" class="btn btn-primary" (click)="goToDashboard()">
              Return to Dashboard
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .transfer-container {
      max-width: 680px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .page-header {
      h2 {
        font-size: 22px;
        font-weight: 700;
        color: var(--color-text-main);
      }
      .subtitle {
        color: var(--color-text-secondary);
        font-size: 13px;
      }
    }

    .transfer-card {
      padding: 32px;
    }

    .sender-summary-banner {
      background: var(--color-primary-light);
      border: 1px solid rgba(36, 92, 69, 0.15);
      border-radius: var(--radius-sm);
      padding: 16px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24px;

      .label {
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 1px;
        color: var(--color-primary);
        display: block;
        margin-bottom: 2px;
      }

      .account-num {
        font-family: monospace;
        font-weight: 600;
        font-size: 15px;
        color: var(--color-text-main);
      }

      .balance {
        font-size: 18px;
        font-weight: 700;
        color: var(--color-primary);
      }
    }

    .form-actions {
      margin-top: 28px;
      display: flex;
      justify-content: flex-end;
    }

    .alert-danger {
      background: var(--color-danger-bg);
      border: 1px solid rgba(198, 83, 83, 0.2);
      color: var(--color-danger);
      padding: 12px 14px;
      border-radius: var(--radius-sm);
      font-size: 13px;
      margin-bottom: 20px;
    }

    .confirmation-step {
      .step-title {
        text-align: center;
        margin-bottom: 24px;

        h3 { font-size: 18px; font-weight: 700; }
        .subtitle { color: var(--color-text-secondary); font-size: 13px; }
      }

      .review-details-box {
        background: var(--color-bg-main);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-sm);
        padding: 20px;
        margin-bottom: 24px;
        display: flex;
        flex-direction: column;
        gap: 14px;

        .review-row {
          display: flex;
          justify-content: space-between;
          font-size: 14px;

          .label { color: var(--color-text-secondary); }
          .val { font-weight: 600; }
          .amount-val { font-size: 18px; color: var(--color-primary); }
        }
      }

      .confirm-actions {
        display: flex;
        justify-content: space-between;
        gap: 16px;
      }
    }

    .receipt-step {
      text-align: center;

      .success-icon {
        width: 68px;
        height: 68px;
        background: var(--color-success-bg);
        color: var(--color-success);
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0 auto 16px;
      }

      h3 { font-size: 20px; font-weight: 700; margin-bottom: 4px; }
      .subtitle { color: var(--color-text-secondary); font-size: 13px; margin-bottom: 24px; }

      .receipt-box {
        background: var(--color-bg-main);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-sm);
        padding: 20px;
        margin-bottom: 24px;
        text-align: left;
        display: flex;
        flex-direction: column;
        gap: 12px;

        .receipt-row {
          display: flex;
          justify-content: space-between;
          font-size: 13px;

          .label { color: var(--color-text-secondary); }
          .val { font-weight: 600; }
        }
      }

      .receipt-actions {
        display: flex;
        justify-content: center;
        gap: 16px;
      }
    }

    .font-mono { font-family: monospace; }
    .font-bold { font-weight: 700; }
    .text-success { color: var(--color-success); }

    .spinner {
      width: 14px;
      height: 14px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-top-color: #ffffff;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `]
})
export class FundTransferComponent implements OnInit {
  currentStep: 'FORM' | 'CONFIRM' | 'RECEIPT' = 'FORM';
  transferForm: FormGroup;
  myAccount: AccountResponse | null = null;
  loading = false;
  submitted = false;
  errorMessage = '';
  receipt: TransactionResponse | null = null;

  constructor(
    private fb: FormBuilder,
    private transferService: TransferService,
    private bankAccountService: BankAccountService,
    private router: Router
  ) {
    this.transferForm = this.fb.group({
      receiverAccountNumber: ['', [Validators.required, Validators.maxLength(20)]],
      amount: [null, [Validators.required, Validators.min(0.01)]],
      description: ['', [Validators.maxLength(255)]]
    });
  }

  ngOnInit(): void {
    this.loadMyAccount();
  }

  get f() {
    return this.transferForm.controls;
  }

  loadMyAccount(): void {
    this.bankAccountService.getMyAccount().subscribe({
      next: (res) => {
        if (res.success) {
          this.myAccount = res.data;
        }
      }
    });
  }

  onReview(): void {
    this.submitted = true;
    this.errorMessage = '';

    if (this.transferForm.invalid) {
      return;
    }

    const requestedAmount = Number(this.transferForm.value.amount);
    if (this.myAccount && requestedAmount > this.myAccount.balance) {
      this.errorMessage = `Insufficient funds: Your available balance is ₹${this.myAccount.balance.toFixed(2)}`;
      return;
    }

    if (this.myAccount && this.transferForm.value.receiverAccountNumber.trim() === this.myAccount.accountNumber) {
      this.errorMessage = 'Sender account and receiver account cannot be the same.';
      return;
    }

    this.currentStep = 'CONFIRM';
  }

  onConfirmTransfer(): void {
    this.loading = true;
    this.errorMessage = '';

    this.transferService.initiateTransfer(this.transferForm.value).subscribe({
      next: (res) => {
        this.loading = false;
        if (res.success && res.data) {
          this.receipt = res.data;
          this.currentStep = 'RECEIPT';
          this.loadMyAccount(); // refresh balance
        }
      },
      error: (err) => {
        this.loading = false;
        if (err.error && err.error.message) {
          this.errorMessage = err.error.message;
        } else {
          this.errorMessage = 'Transfer failed. Please check the details and try again.';
        }
      }
    });
  }

  resetForm(): void {
    this.transferForm.reset();
    this.submitted = false;
    this.errorMessage = '';
    this.receipt = null;
    this.currentStep = 'FORM';
  }

  goToDashboard(): void {
    this.router.navigate(['/customer/dashboard']);
  }
}
