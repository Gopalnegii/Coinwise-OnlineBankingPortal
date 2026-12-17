import { apiRequest } from './client';
import type {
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
  TransferRequest,
  UpdateCustomerRequest,
  UserResponse
} from '../types/api';

export const authApi = {
  login: (payload: LoginRequest) =>
    apiRequest<ApiResponse<AuthResponse>>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload)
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
    })
};

export const bankAccountApi = {
  getMyAccount: () => apiRequest<ApiResponse<AccountResponse>>('/accounts/me'),
  getMyBalance: () => apiRequest<ApiResponse<BalanceResponse>>('/accounts/me/balance'),
  create: (payload: CreateAccountRequest) =>
    apiRequest<ApiResponse<AccountResponse>>('/accounts', {
      method: 'POST',
      body: JSON.stringify(payload)
    })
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
  getMyTransactions: (page = 0, size = 10) =>
    apiRequest<ApiResponse<PageResponse<TransactionResponse>>>(`/transactions/me?page=${page}&size=${size}`),
  getAll: (page = 0, size = 10) =>
    apiRequest<ApiResponse<PageResponse<TransactionResponse>>>(`/transactions?page=${page}&size=${size}`)
};

export const transferApi = {
  initiate: (payload: TransferRequest) =>
    apiRequest<ApiResponse<TransactionResponse>>('/transfers', {
      method: 'POST',
      body: JSON.stringify(payload)
    })
};
