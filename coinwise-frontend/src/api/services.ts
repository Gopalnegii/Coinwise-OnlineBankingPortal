import { apiRequest } from './client';
import type {
  AccountApplicationRequest,
  AccountApplicationResponse,
  AccountLookupResponse,
  AccountResponse,
  ApiResponse,
  AuthResponse,
  BalanceResponse,
  CreateAccountRequest,
  CreateCustomerRequest,
  CreateOfficerRequest,
  CustomerResponse,
  LoginRequest,
  PageResponse,
  TransactionResponse,
  TransferOtpRequest,
  TransferOtpResponse,
  TransferRequest,
  UpdateCustomerRequest,
  UserResponse
} from '../types/api';

function buildDateParams(page: number, size: number, startDate?: string, endDate?: string): string {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size)
  });
  if (startDate && endDate) {
    params.set('startDate', `${startDate}T00:00:00`);
    params.set('endDate', `${endDate}T23:59:59`);
  }
  return params.toString();
}

export const authApi = {
  login: (payload: LoginRequest) =>
    apiRequest<ApiResponse<AuthResponse>>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  forgotPassword: (email: string) =>
    apiRequest<ApiResponse<null>>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email })
    }),
  resetPassword: (token: string, newPassword: string) =>
    apiRequest<ApiResponse<null>>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword })
    })
};

export const customerApi = {
  getMyProfile: () => apiRequest<ApiResponse<CustomerResponse>>('/customers/me'),
  updateMyProfile: (payload: UpdateCustomerRequest) =>
    apiRequest<ApiResponse<CustomerResponse>>('/customers/me', {
      method: 'PUT',
      body: JSON.stringify(payload)
    }),
  getAll: (search?: string) => {
    const q = search?.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    return apiRequest<ApiResponse<CustomerResponse[]>>(`/customers${q}`);
  },
  create: (payload: CreateCustomerRequest) =>
    apiRequest<ApiResponse<CustomerResponse>>('/customers', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  update: (id: number, payload: UpdateCustomerRequest) =>
    apiRequest<ApiResponse<CustomerResponse>>(`/customers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    }),
  resendWelcome: (id: number) =>
    apiRequest<ApiResponse<boolean>>(`/customers/${id}/resend-welcome`, {
      method: 'POST'
    }),
  updateKycStatus: (id: number, status: 'PENDING' | 'VERIFIED' | 'REJECTED') =>
    apiRequest<ApiResponse<CustomerResponse>>(
      `/customers/${id}/kyc-status?status=${encodeURIComponent(status)}`,
      { method: 'PATCH' }
    )
};

export const bankAccountApi = {
  getMyAccount: () => apiRequest<ApiResponse<AccountResponse>>('/accounts/me'),
  getMyBalance: () => apiRequest<ApiResponse<BalanceResponse>>('/accounts/me/balance'),
  lookup: (accountNumber: string) =>
    apiRequest<ApiResponse<AccountLookupResponse>>(
      `/accounts/lookup?accountNumber=${encodeURIComponent(accountNumber.trim())}`
    ),
  create: (payload: CreateAccountRequest) =>
    apiRequest<ApiResponse<AccountResponse>>('/accounts', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  updateStatus: (id: number, status: 'ACTIVE' | 'INACTIVE' | 'CLOSED') =>
    apiRequest<ApiResponse<AccountResponse>>(
      `/accounts/${id}/status?status=${encodeURIComponent(status)}`,
      { method: 'PATCH' }
    )
};

export const applicationApi = {
  submit: (payload: AccountApplicationRequest) =>
    apiRequest<ApiResponse<AccountApplicationResponse>>('/applications', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  list: (status?: string) => {
    const q = status?.trim() ? `?status=${encodeURIComponent(status.trim())}` : '';
    return apiRequest<ApiResponse<AccountApplicationResponse[]>>(`/applications${q}`);
  },
  approve: (id: number) =>
    apiRequest<ApiResponse<CustomerResponse>>(`/applications/${id}/approve`, {
      method: 'POST'
    }),
  reject: (id: number, reason?: string) => {
    const q = reason?.trim() ? `?reason=${encodeURIComponent(reason.trim())}` : '';
    return apiRequest<ApiResponse<AccountApplicationResponse>>(`/applications/${id}/reject${q}`, {
      method: 'POST'
    });
  }
};

export const officerApi = {
  getAll: (search?: string) => {
    const q = search?.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    return apiRequest<ApiResponse<UserResponse[]>>(`/admin/officers${q}`);
  },
  create: (payload: CreateOfficerRequest) =>
    apiRequest<ApiResponse<UserResponse>>('/admin/officers', {
      method: 'POST',
      body: JSON.stringify(payload)
    })
};

export const transactionApi = {
  getMyTransactions: (page = 0, size = 10, startDate?: string, endDate?: string) =>
    apiRequest<ApiResponse<PageResponse<TransactionResponse>>>(
      `/transactions/me?${buildDateParams(page, size, startDate, endDate)}`
    ),
  getAll: (page = 0, size = 10, startDate?: string, endDate?: string) =>
    apiRequest<ApiResponse<PageResponse<TransactionResponse>>>(
      `/transactions?${buildDateParams(page, size, startDate, endDate)}`
    )
};

export const transferApi = {
  sendOtp: (payload: TransferOtpRequest) =>
    apiRequest<ApiResponse<TransferOtpResponse>>('/transfers/otp', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  initiate: (payload: TransferRequest, idempotencyKey?: string) =>
    apiRequest<ApiResponse<TransactionResponse>>('/transfers', {
      method: 'POST',
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
      body: JSON.stringify(payload)
    })
};
