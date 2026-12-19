export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: string[];
  timestamp: string;
}

export interface PageResponse<T> {
  content: T[];
  pageNumber: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export type RoleType = 'SUPER_ADMIN' | 'BANK_OFFICER' | 'CUSTOMER';

export interface AuthResponse {
  token: string;
  tokenType: string;
  expiresIn: number;
  userId: number;
  username: string;
  email: string;
  role: RoleType;
}

export interface CustomerResponse {
  customerId: number;
  userId: number;
  username: string;
  email: string;
  userStatus?: string;
  fullName: string;
  phone: string;
  address: string;
  dateOfBirth: string;
  createdAt: string;
  accountId?: number;
  accountNumber?: string;
  balance?: number;
  accountStatus?: 'ACTIVE' | 'INACTIVE' | 'CLOSED';
  kycIdType?: string;
  kycIdMasked?: string;
  kycStatus?: 'PENDING' | 'VERIFIED' | 'REJECTED';
}

export interface AccountResponse {
  accountId: number;
  customerId: number;
  customerName: string;
  accountNumber: string;
  balance: number;
  status: 'ACTIVE' | 'INACTIVE' | 'CLOSED';
  createdAt: string;
}

export interface BalanceResponse {
  accountNumber: string;
  balance: number;
  status: 'ACTIVE' | 'INACTIVE' | 'CLOSED';
}

export interface AccountLookupResponse {
  accountNumber: string;
  maskedName: string;
  status: 'ACTIVE' | 'INACTIVE' | 'CLOSED';
}

export interface TransactionResponse {
  transactionId: number;
  senderAccountId: number;
  senderAccountNumber: string;
  senderCustomerName: string;
  receiverAccountId: number;
  receiverAccountNumber: string;
  receiverCustomerName: string;
  amount: number;
  transactionDate: string;
  description?: string;
  transactionType?: 'DEBIT' | 'CREDIT';
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface CreateCustomerRequest {
  username: string;
  email: string;
  password?: string;
  fullName: string;
  phone: string;
  address: string;
  dateOfBirth: string;
  kycIdType?: string;
  kycIdNumber?: string;
  openAccountImmediately?: boolean;
  initialDeposit?: number;
}

export interface AccountApplicationRequest {
  username: string;
  email: string;
  fullName: string;
  phone: string;
  address: string;
  dateOfBirth: string;
  kycIdType: string;
  kycIdNumber: string;
  initialDeposit: number;
}

export interface AccountApplicationResponse {
  applicationId: number;
  username: string;
  email: string;
  fullName: string;
  phone: string;
  address: string;
  dateOfBirth: string;
  kycIdType: string;
  kycIdMasked: string;
  initialDeposit: number;
  status: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface UserResponse {
  userId: number;
  username: string;
  email: string;
  role: string;
  status: string;
  createdAt: string;
}

export interface CreateOfficerRequest {
  username: string;
  email: string;
  password: string;
}

export interface UpdateCustomerRequest {
  fullName: string;
  phone: string;
  address: string;
}

export interface CreateAccountRequest {
  customerId: number;
  initialDeposit: number;
}

export interface TransferRequest {
  receiverAccountNumber: string;
  amount: number;
  description?: string;
  otp: string;
}

export interface TransferOtpRequest {
  receiverAccountNumber: string;
  amount: number;
}

export interface TransferOtpResponse {
  maskedEmail: string;
  expiresInSeconds: number;
  emailDelivered: boolean;
}
