import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ApiResponse, AuthResponse } from '../../../core/models/api.models';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="login-wrapper">
      <div class="login-card">
        <div class="brand-header">
          <div class="logo-icon">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v4M12 14v4M16 14v4"/>
            </svg>
          </div>
          <h1>COINWISE</h1>
          <p class="subtitle">SECURE ONLINE BANKING PORTAL</p>
        </div>

        <div *ngIf="errorMessage" class="alert alert-danger">
          {{ errorMessage }}
        </div>

        <form [formGroup]="loginForm" (ngSubmit)="onSubmit()">
          <div class="form-group">
            <label for="username">Username or Email</label>
            <input 
              id="username"
              type="text" 
              class="form-control" 
              [class.is-invalid]="f['username'].invalid && (f['username'].dirty || f['username'].touched || submitted)"
              formControlName="username" 
              placeholder="Enter username or email"
              autocomplete="username">
            <div *ngIf="f['username'].errors && (f['username'].dirty || f['username'].touched || submitted)" class="error-message">
              <span *ngIf="f['username'].errors['required']">Username or email is required.</span>
              <span *ngIf="f['username'].errors['minlength']">Must be at least 3 characters.</span>
            </div>
          </div>

          <div class="form-group">
            <label for="password">Password</label>
            <div class="password-input-wrapper">
              <input 
                id="password"
                [type]="showPassword ? 'text' : 'password'" 
                class="form-control" 
                [class.is-invalid]="f['password'].invalid && (f['password'].dirty || f['password'].touched || submitted)"
                formControlName="password" 
                placeholder="Enter password"
                autocomplete="current-password">
              <button type="button" class="btn-toggle-pw" (click)="togglePasswordVisibility()">
                {{ showPassword ? 'Hide' : 'Show' }}
              </button>
            </div>
            <div *ngIf="f['password'].errors && (f['password'].dirty || f['password'].touched || submitted)" class="error-message">
              <span *ngIf="f['password'].errors['required']">Password is required.</span>
              <span *ngIf="f['password'].errors['minlength']">Password must be at least 6 characters.</span>
            </div>
          </div>

          <button type="submit" class="btn btn-primary btn-block" [disabled]="loading">
            <span *ngIf="loading" class="spinner"></span>
            <span>{{ loading ? 'Signing In...' : 'Log On' }}</span>
          </button>
        </form>

        <div class="login-footer">
          <p>By logging in, you agree to our Terms of Use and Security Policy.</p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-wrapper {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #172923 0%, #245C45 100%);
      padding: 20px;
    }

    .login-card {
      width: 100%;
      max-width: 440px;
      background: #FFFFFF;
      border-radius: var(--radius-lg);
      padding: 40px;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
    }

    .brand-header {
      text-align: center;
      margin-bottom: 28px;

      .logo-icon {
        width: 60px;
        height: 60px;
        margin: 0 auto 16px;
        background-color: var(--color-primary-light);
        color: var(--color-primary);
        border-radius: var(--radius-full);
        display: flex;
        align-items: center;
        justify-content: center;
      }

      h1 {
        font-size: 22px;
        font-weight: 700;
        letter-spacing: 1px;
        color: var(--color-primary);
        margin-bottom: 4px;
      }

      .subtitle {
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 1.5px;
        color: var(--color-text-secondary);
      }
    }

    .alert-danger {
      background-color: var(--color-danger-bg);
      border: 1px solid rgba(198, 83, 83, 0.3);
      color: var(--color-danger);
      padding: 12px 14px;
      border-radius: var(--radius-sm);
      font-size: 13px;
      margin-bottom: 20px;
      text-align: center;
    }

    .password-input-wrapper {
      position: relative;

      input {
        padding-right: 65px;
      }

      .btn-toggle-pw {
        position: absolute;
        right: 12px;
        top: 50%;
        transform: translateY(-50%);
        font-size: 12px;
        font-weight: 600;
        color: var(--color-primary);
        padding: 4px;

        &:hover {
          color: var(--color-accent);
        }
      }
    }

    .btn-block {
      width: 100%;
      padding: 12px;
      font-size: 15px;
      margin-top: 10px;
    }

    .spinner {
      width: 16px;
      height: 16px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-top-color: #ffffff;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    .login-footer {
      margin-top: 32px;
      text-align: center;
      font-size: 12px;
      color: var(--color-text-muted);
      border-top: 1px solid var(--color-border);
      padding-top: 20px;

      p {
        margin: 0;
      }
    }
  `]
})
export class LoginComponent {
  loginForm: FormGroup;
  loading = false;
  submitted = false;
  showPassword = false;
  errorMessage = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.loginForm = this.fb.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  get f() {
    return this.loginForm.controls;
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  onSubmit(): void {
    this.submitted = true;
    this.errorMessage = '';

    if (this.loginForm.invalid) {
      return;
    }

    this.loading = true;
    this.authService.login(this.loginForm.value).subscribe({
      next: (res: ApiResponse<AuthResponse>) => {
        this.loading = false;
        if (res.success && res.data) {
          const role = res.data.role;
          if (role === 'CUSTOMER') {
            this.router.navigate(['/customer/dashboard'], { replaceUrl: true });
          } else if (role === 'BANK_OFFICER') {
            this.router.navigate(['/officer/dashboard'], { replaceUrl: true });
          } else if (role === 'SUPER_ADMIN') {
            this.router.navigate(['/admin/dashboard'], { replaceUrl: true });
          } else {
            this.router.navigate(['/'], { replaceUrl: true });
          }
        }
      },
      error: (err: any) => {
        this.loading = false;
        if (err.error && err.error.message) {
          this.errorMessage = err.error.message;
        } else if (err.status === 401) {
          this.errorMessage = 'Invalid username or password.';
        } else {
          this.errorMessage = 'Unable to connect to Coinwise server. Please try again.';
        }
      }
    });
  }
}
