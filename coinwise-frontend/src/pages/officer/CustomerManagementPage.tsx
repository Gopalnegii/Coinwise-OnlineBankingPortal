import React, { useEffect, useMemo, useState } from 'react';
import { ApiError } from '../../api/client';
import { applicationApi, bankAccountApi, customerApi } from '../../api/services';
import { EmptyState, TableSkeleton } from '../../components/UiFeedback';
import { useToast } from '../../context/ToastContext';
import type { AccountApplicationResponse, CustomerResponse } from '../../types/api';
import { formatAmount, formatDateTime } from '../../utils/format';

type ActiveTab = 'CUSTOMERS' | 'APPLICATIONS';
type StatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE' | 'CLOSED' | 'NO_ACCOUNT';

function isAtLeast18(dob: string): boolean {
  if (!dob) return false;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return false;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age >= 18;
}

export const CustomerManagementPage: React.FC = () => {
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<ActiveTab>('CUSTOMERS');
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [applications, setApplications] = useState<AccountApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingApps, setLoadingApps] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  const [showWizardModal, setShowWizardModal] = useState(false);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(1);
  const [onboardReceipt, setOnboardReceipt] = useState<CustomerResponse | null>(null);

  const [showAccountModal, setShowAccountModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<number | null>(null);

  // Wizard Form Fields (no password — auto-generated & emailed via Brevo)
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [address, setAddress] = useState('');
  const [kycIdType, setKycIdType] = useState('PAN');
  const [kycIdNumber, setKycIdNumber] = useState('');
  const [openAccountImmediately, setOpenAccountImmediately] = useState(true);
  const [initialDeposit, setInitialDeposit] = useState('0.00');
  const [submittedWizard, setSubmittedWizard] = useState(false);
  const [wizardError, setWizardError] = useState('');

  // Standalone Account Modal
  const [standaloneDeposit, setStandaloneDeposit] = useState('0.00');
  const [submittedAccount, setSubmittedAccount] = useState(false);
  const [accountModalError, setAccountModalError] = useState('');

  // Edit Customer Modal
  const [editFullName, setEditFullName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editError, setEditError] = useState('');

  const fetchCustomers = (query: string) => {
    setLoading(true);
    customerApi.getAll(query)
      .then((res) => {
        setCustomers(res.success && Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => setCustomers([]))
      .finally(() => {
        setLoading(false);
        setSearching(false);
      });
  };

  const fetchApplications = () => {
    setLoadingApps(true);
    applicationApi.list()
      .then((res) => {
        setApplications(res.success && Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => setApplications([]))
      .finally(() => setLoadingApps(false));
  };

  useEffect(() => {
    setSearching(Boolean(searchQuery));
    const timer = setTimeout(() => {
      fetchCustomers(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    fetchApplications();
  }, []);

  const pendingAppCount = useMemo(
    () => applications.filter((a) => a.status === 'PENDING_APPROVAL').length,
    [applications]
  );

  const filteredCustomers = useMemo(() => {
    if (statusFilter === 'ALL') return customers;
    if (statusFilter === 'NO_ACCOUNT') return customers.filter((c) => !c.accountNumber);
    return customers.filter((c) => c.accountStatus === statusFilter);
  }, [customers, statusFilter]);

  const closeModals = () => {
    setShowWizardModal(false);
    setShowAccountModal(false);
    setShowEditModal(false);
    setWizardError('');
    setAccountModalError('');
    setEditError('');
    setSelectedCustomer(null);
  };

  useEffect(() => {
    if (!showWizardModal && !showAccountModal && !showEditModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModals();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showWizardModal, showAccountModal, showEditModal]);

  const openWizardModal = () => {
    setUsername('');
    setEmail('');
    setFullName('');
    setPhone('');
    setDateOfBirth('');
    setAddress('');
    setKycIdType('PAN');
    setKycIdNumber('');
    setOpenAccountImmediately(true);
    setInitialDeposit('1000.00');
    setSubmittedWizard(false);
    setWizardError('');
    setOnboardReceipt(null);
    setWizardStep(1);
    setShowWizardModal(true);
  };

  const openAccountModal = (cust: CustomerResponse) => {
    setSelectedCustomer(cust);
    setStandaloneDeposit('0.00');
    setSubmittedAccount(false);
    setAccountModalError('');
    setShowAccountModal(true);
  };

  const openEditModal = (cust: CustomerResponse) => {
    setSelectedCustomer(cust);
    setEditFullName(cust.fullName);
    setEditPhone(cust.phone);
    setEditAddress(cust.address);
    setEditError('');
    setShowEditModal(true);
  };

  const step1Invalid =
    !fullName.trim() ||
    username.trim().length < 3 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    !/^[0-9]{10,15}$/.test(phone.trim()) ||
    !isAtLeast18(dateOfBirth) ||
    !address.trim();

  const handleWizardNext = () => {
    setSubmittedWizard(true);
    setWizardError('');
    if (wizardStep === 1 && step1Invalid) return;
    if (wizardStep === 2 && kycIdNumber.trim().length > 0 && kycIdNumber.trim().length < 4) {
      setWizardError('KYC ID number must be at least 4 characters (or leave blank to verify later).');
      return;
    }
    setSubmittedWizard(false);
    setWizardStep((prev) => (prev + 1) as 1 | 2 | 3 | 4);
  };

  const handleOnboardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setWizardError('');
    const parsedDeposit = Number(initialDeposit);
    if (openAccountImmediately && (Number.isNaN(parsedDeposit) || parsedDeposit < 0)) {
      setWizardError('Initial deposit cannot be negative.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await customerApi.create({
        username: username.trim(),
        email: email.trim(),
        fullName: fullName.trim(),
        phone: phone.trim(),
        dateOfBirth,
        address: address.trim(),
        kycIdType: kycIdNumber.trim() ? kycIdType : undefined,
        kycIdNumber: kycIdNumber.trim() || undefined,
        openAccountImmediately,
        initialDeposit: openAccountImmediately ? parsedDeposit : undefined
      });
      setOnboardReceipt(res.data);
      setWizardStep(4);
      showToast(`Customer ${res.data.fullName} onboarded! Welcome email sent.`, 'success');
      fetchCustomers(searchQuery);
    } catch (err) {
      setWizardError(err instanceof ApiError ? err.message : 'Failed to onboard customer.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedAccount(true);
    setAccountModalError('');
    const parsed = Number(standaloneDeposit);
    if (!selectedCustomer || standaloneDeposit === '' || Number.isNaN(parsed) || parsed < 0) return;

    setSubmitting(true);
    try {
      const res = await bankAccountApi.create({
        customerId: selectedCustomer.customerId,
        initialDeposit: parsed
      });
      closeModals();
      showToast(`Bank account ${res.data.accountNumber} opened!`, 'success');
      fetchCustomers(searchQuery);
    } catch (err) {
      setAccountModalError(err instanceof ApiError ? err.message : 'Failed to create bank account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditError('');
    if (!selectedCustomer) return;
    if (!editFullName.trim() || !/^[0-9]{10,15}$/.test(editPhone.trim()) || !editAddress.trim()) {
      setEditError('Please enter valid name, 10-15 digit phone, and address.');
      return;
    }

    setSubmitting(true);
    try {
      await customerApi.update(selectedCustomer.customerId, {
        fullName: editFullName.trim(),
        phone: editPhone.trim(),
        address: editAddress.trim()
      });
      closeModals();
      showToast('Customer details updated.', 'success');
      fetchCustomers(searchQuery);
    } catch (err) {
      setEditError(err instanceof ApiError ? err.message : 'Failed to update customer.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAccountStatus = async (cust: CustomerResponse, status: 'ACTIVE' | 'INACTIVE' | 'CLOSED') => {
    if (!cust.accountId) return;
    if (status === 'CLOSED' && !window.confirm(`Permanently close account ${cust.accountNumber}? This cannot be undone.`)) {
      return;
    }
    setActionBusyId(cust.customerId);
    try {
      await bankAccountApi.updateStatus(cust.accountId, status);
      showToast(`Account ${cust.accountNumber} marked ${status}.`, 'success');
      fetchCustomers(searchQuery);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not update account status.', 'error');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleVerifyKyc = async (cust: CustomerResponse) => {
    setActionBusyId(cust.customerId);
    try {
      await customerApi.updateKycStatus(cust.customerId, 'VERIFIED');
      showToast(`KYC verified for ${cust.fullName}.`, 'success');
      fetchCustomers(searchQuery);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not update KYC status.', 'error');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleResendWelcome = async (cust: CustomerResponse) => {
    setActionBusyId(cust.customerId);
    try {
      const res = await customerApi.resendWelcome(cust.customerId);
      showToast(res.message || 'Welcome link resent.', 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Could not resend welcome link.', 'error');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleApproveApp = async (app: AccountApplicationResponse) => {
    setActionBusyId(app.applicationId);
    try {
      const res = await applicationApi.approve(app.applicationId);
      showToast(`Approved! Account ${res.data.accountNumber || ''} created & welcome email sent.`, 'success');
      fetchApplications();
      fetchCustomers(searchQuery);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Approval failed.', 'error');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleRejectApp = async (app: AccountApplicationResponse) => {
    const reason = window.prompt(`Optional reason for rejecting ${app.fullName}'s application:`) ?? undefined;
    setActionBusyId(app.applicationId);
    try {
      await applicationApi.reject(app.applicationId, reason);
      showToast(`Application APP-${app.applicationId} rejected.`, 'info');
      fetchApplications();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Rejection failed.', 'error');
    } finally {
      setActionBusyId(null);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2>Customer &amp; Account Registry</h2>
          <p className="subtitle">Guided onboarding, KYC verification, lifecycle controls, and self-service approvals.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openWizardModal}>
          + Onboard Customer
        </button>
      </div>

      {/* Tabs: Customers | Applications */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`btn btn-sm ${activeTab === 'CUSTOMERS' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('CUSTOMERS')}
        >
          Customers ({customers.length})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${activeTab === 'APPLICATIONS' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => {
            setActiveTab('APPLICATIONS');
            fetchApplications();
          }}
        >
          Applications
          {pendingAppCount > 0 && (
            <span className="badge badge-warning" style={{ marginLeft: 4 }}>
              {pendingAppCount} pending
            </span>
          )}
        </button>
      </div>

      {activeTab === 'CUSTOMERS' ? (
        <div className="card table-card">
          <div className="toolbar">
            <div className="search-box">
              <div className="search-input-wrapper">
                <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="text"
                  className="form-control search-input"
                  placeholder="Search by name, email, phone or account..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button type="button" className="clear-btn" onClick={() => setSearchQuery('')}>✕</button>
                )}
              </div>
              {searching && <span className="search-indicator">Searching...</span>}
            </div>

            <div className="filter-group">
              {(['ALL', 'ACTIVE', 'INACTIVE', 'CLOSED', 'NO_ACCOUNT'] as StatusFilter[]).map((chip) => (
                <button
                  key={chip}
                  type="button"
                  className={`btn btn-xs ${statusFilter === chip ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setStatusFilter(chip)}
                >
                  {chip.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <TableSkeleton rows={5} cols={7} />
          ) : filteredCustomers.length === 0 ? (
            <EmptyState
              title="No matching customers"
              description="Try changing your search query or account status filter."
              action={
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('ALL');
                  }}
                >
                  Reset Filters
                </button>
              }
            />
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Contact</th>
                    <th>KYC</th>
                    <th>Account</th>
                    <th>Balance</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.map((cust) => (
                    <tr key={cust.customerId}>
                      <td>
                        <strong>{cust.fullName}</strong>
                        <div className="text-secondary font-mono">@{cust.username}</div>
                      </td>
                      <td>
                        <div>{cust.email}</div>
                        <div className="text-secondary">{cust.phone}</div>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            cust.kycStatus === 'VERIFIED'
                              ? 'badge-success'
                              : cust.kycStatus === 'REJECTED'
                                ? 'badge-danger'
                                : 'badge-warning'
                          }`}
                        >
                          {cust.kycStatus || 'PENDING'}
                        </span>
                        {cust.kycIdMasked && (
                          <div className="text-secondary font-mono" style={{ fontSize: 11, marginTop: 3 }}>
                            {cust.kycIdType}: {cust.kycIdMasked}
                          </div>
                        )}
                      </td>
                      <td>
                        {cust.accountNumber ? (
                          <span className="font-mono">{cust.accountNumber}</span>
                        ) : (
                          <span className="badge badge-warning">NO ACCOUNT</span>
                        )}
                      </td>
                      <td>
                        {cust.balance !== undefined && cust.balance !== null ? (
                          <span className="font-bold">₹{formatAmount(cust.balance)}</span>
                        ) : (
                          <span className="text-secondary">-</span>
                        )}
                      </td>
                      <td>
                        {cust.accountStatus ? (
                          <span
                            className={`badge ${
                              cust.accountStatus === 'ACTIVE'
                                ? 'badge-success'
                                : cust.accountStatus === 'INACTIVE'
                                  ? 'badge-warning'
                                  : 'badge-danger'
                            }`}
                          >
                            {cust.accountStatus}
                          </span>
                        ) : (
                          <span className="text-secondary">-</span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {!cust.accountNumber && (
                            <button
                              type="button"
                              className="btn btn-primary btn-xs"
                              onClick={() => openAccountModal(cust)}
                            >
                              + Account
                            </button>
                          )}
                          {cust.accountId && cust.accountStatus === 'ACTIVE' && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-xs"
                              disabled={actionBusyId === cust.customerId}
                              onClick={() => handleAccountStatus(cust, 'INACTIVE')}
                            >
                              Freeze
                            </button>
                          )}
                          {cust.accountId && cust.accountStatus === 'INACTIVE' && (
                            <button
                              type="button"
                              className="btn btn-primary btn-xs"
                              disabled={actionBusyId === cust.customerId}
                              onClick={() => handleAccountStatus(cust, 'ACTIVE')}
                            >
                              Unfreeze
                            </button>
                          )}
                          {cust.accountId && cust.accountStatus !== 'CLOSED' && (
                            <button
                              type="button"
                              className="btn btn-danger btn-xs"
                              disabled={actionBusyId === cust.customerId}
                              onClick={() => handleAccountStatus(cust, 'CLOSED')}
                            >
                              Close
                            </button>
                          )}
                          {cust.kycStatus !== 'VERIFIED' && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-xs"
                              disabled={actionBusyId === cust.customerId}
                              onClick={() => handleVerifyKyc(cust)}
                            >
                              Verify KYC
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-secondary btn-xs"
                            onClick={() => openEditModal(cust)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-xs"
                            disabled={actionBusyId === cust.customerId}
                            onClick={() => handleResendWelcome(cust)}
                            title="Send a fresh 24-hour Set-Password link via Brevo"
                          >
                            Send Link
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="card table-card">
          <div className="card-header">
            <div>
              <h3>Self-Service Account Applications</h3>
              <p className="text-secondary">Review and approve online applications from prospective customers.</p>
            </div>
            <button type="button" className="btn btn-secondary btn-xs" onClick={fetchApplications}>
              Refresh
            </button>
          </div>

          {loadingApps ? (
            <TableSkeleton rows={4} cols={6} />
          ) : applications.length === 0 ? (
            <EmptyState
              title="No applications yet"
              description="Prospective customers can apply via the 'Open an account' link on the sign-in page."
            />
          ) : (
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Ref</th>
                    <th>Applicant</th>
                    <th>KYC</th>
                    <th>Initial Deposit</th>
                    <th>Submitted</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map((app) => (
                    <tr key={app.applicationId}>
                      <td className="font-mono">APP-{app.applicationId}</td>
                      <td>
                        <strong>{app.fullName}</strong>
                        <div className="text-secondary">{app.email} · {app.phone}</div>
                      </td>
                      <td className="font-mono">{app.kycIdType}: {app.kycIdMasked}</td>
                      <td className="font-bold">₹{formatAmount(app.initialDeposit)}</td>
                      <td>{formatDateTime(app.createdAt)}</td>
                      <td>
                        <span
                          className={`badge ${
                            app.status === 'APPROVED'
                              ? 'badge-success'
                              : app.status === 'REJECTED'
                                ? 'badge-danger'
                                : 'badge-warning'
                          }`}
                        >
                          {app.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td>
                        {app.status === 'PENDING_APPROVAL' ? (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-primary btn-xs"
                              disabled={actionBusyId === app.applicationId}
                              onClick={() => handleApproveApp(app)}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-xs"
                              disabled={actionBusyId === app.applicationId}
                              onClick={() => handleRejectApp(app)}
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-secondary">{app.reviewedBy ? `by ${app.reviewedBy}` : '-'}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Guided 3-Step Onboarding Wizard Modal */}
      {showWizardModal && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModals();
          }}
        >
          <div className="modal-card" style={{ maxWidth: 580 }}>
            <div className="modal-header">
              <h3>Onboard New Customer</h3>
              <button type="button" className="close-btn" onClick={closeModals}>✕</button>
            </div>

            <div className="modal-body">
              <div className="transfer-stepper" style={{ marginBottom: 22 }}>
                <div className={`step-item${wizardStep === 1 ? ' active' : ' done'}`}>
                  <span className="step-circle">{wizardStep > 1 ? '✓' : '1'}</span>
                  <span>Personal</span>
                </div>
                <div className={`step-line${wizardStep > 1 ? ' done' : ''}`} />
                <div className={`step-item${wizardStep === 2 ? ' active' : wizardStep > 2 ? ' done' : ''}`}>
                  <span className="step-circle">{wizardStep > 2 ? '✓' : '2'}</span>
                  <span>KYC</span>
                </div>
                <div className={`step-line${wizardStep > 2 ? ' done' : ''}`} />
                <div className={`step-item${wizardStep === 3 ? ' active' : wizardStep > 3 ? ' done' : ''}`}>
                  <span className="step-circle">{wizardStep > 3 ? '✓' : '3'}</span>
                  <span>Account</span>
                </div>
              </div>

              {wizardError && <div className="modal-alert-danger">{wizardError}</div>}

              {wizardStep === 1 && (
                <>
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="w-fullName">Full Name</label>
                      <input id="w-fullName" className="form-control" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Priya Sharma" />
                      {submittedWizard && !fullName.trim() && <div className="error-message">Required.</div>}
                    </div>
                    <div className="form-group">
                      <label htmlFor="w-dob">Date of Birth (18+)</label>
                      <input id="w-dob" type="date" className="form-control" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} />
                      {submittedWizard && !isAtLeast18(dateOfBirth) && <div className="error-message">Must be at least 18 years old.</div>}
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="w-username">Username</label>
                      <input id="w-username" className="form-control" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="priya.sharma" />
                      {submittedWizard && username.trim().length < 3 && <div className="error-message">Min 3 chars.</div>}
                    </div>
                    <div className="form-group">
                      <label htmlFor="w-phone">Phone (10-15 digits)</label>
                      <input id="w-phone" className="form-control" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="9876543210" />
                      {submittedWizard && !/^[0-9]{10,15}$/.test(phone.trim()) && <div className="error-message">10-15 digits required.</div>}
                    </div>
                  </div>
                  <div className="form-group">
                    <label htmlFor="w-email">Email Address</label>
                    <input id="w-email" type="email" className="form-control" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="priya@gmail.com" />
                    {submittedWizard && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && <div className="error-message">Valid email required.</div>}
                  </div>
                  <div className="form-group">
                    <label htmlFor="w-address">Address</label>
                    <input id="w-address" className="form-control" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="123 Street, City" />
                    {submittedWizard && !address.trim() && <div className="error-message">Required.</div>}
                  </div>
                </>
              )}

              {wizardStep === 2 && (
                <>
                  <div className="alert alert-info" style={{ marginBottom: 18, fontSize: 12.5 }}>
                    No password is requested here — Coinwise automatically emails a 24-hour <strong>Set Your Password</strong> link to the customer via Brevo.
                  </div>
                  <div className="form-group">
                    <label htmlFor="w-kyc-type">Government ID Type</label>
                    <select id="w-kyc-type" className="form-control" value={kycIdType} onChange={(e) => setKycIdType(e.target.value)}>
                      <option value="PAN">PAN Card</option>
                      <option value="AADHAAR">Aadhaar Card</option>
                      <option value="PASSPORT">Passport</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="w-kyc-num">ID Number (stored masked — last 4 digits only)</label>
                    <input id="w-kyc-num" className="form-control font-mono" value={kycIdNumber} onChange={(e) => setKycIdNumber(e.target.value)} placeholder="Leave blank for PENDING KYC" />
                  </div>
                </>
              )}

              {wizardStep === 3 && (
                <form id="wizard-final-form" onSubmit={handleOnboardSubmit}>
                  <div className="form-group">
                    <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={openAccountImmediately}
                        onChange={(e) => setOpenAccountImmediately(e.target.checked)}
                      />
                      <span>Open bank account immediately in this step</span>
                    </label>
                  </div>
                  {openAccountImmediately && (
                    <div className="form-group">
                      <label htmlFor="w-deposit">Initial Deposit (₹)</label>
                      <input
                        id="w-deposit"
                        type="number"
                        step="0.01"
                        min="0"
                        className="form-control"
                        value={initialDeposit}
                        onChange={(e) => setInitialDeposit(e.target.value)}
                      />
                    </div>
                  )}
                  <div className="review-details-box" style={{ marginBottom: 0 }}>
                    <div className="review-row"><span className="label">Customer</span><span className="val">{fullName}</span></div>
                    <div className="review-row"><span className="label">Username / Email</span><span className="val">{username} · {email}</span></div>
                    <div className="review-row"><span className="label">KYC Status</span><span className="val">{kycIdNumber.trim() ? `${kycIdType} (VERIFIED)` : 'PENDING'}</span></div>
                    <div className="review-row"><span className="label">Password Setup</span><span className="val text-success">Emailed via Brevo (24h link)</span></div>
                  </div>
                </form>
              )}

              {wizardStep === 4 && onboardReceipt && (
                <div className="receipt-step">
                  <div className="success-icon">
                    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <h3>Customer Onboarded!</h3>
                  <p className="subtitle">A 24-hour Set-Password link has been sent to {onboardReceipt.email}.</p>
                  <div className="receipt-box">
                    <div className="receipt-row"><span className="label">Customer</span><span className="val">{onboardReceipt.fullName}</span></div>
                    <div className="receipt-row"><span className="label">Username</span><span className="val font-mono">{onboardReceipt.username}</span></div>
                    {onboardReceipt.accountNumber && (
                      <div className="receipt-row"><span className="label">Account Number</span><span className="val font-mono text-success">{onboardReceipt.accountNumber}</span></div>
                    )}
                    <div className="receipt-row"><span className="label">KYC Status</span><span className="val">{onboardReceipt.kycStatus}</span></div>
                  </div>
                </div>
              )}
            </div>

            <div className="modal-footer">
              {wizardStep < 4 ? (
                <>
                  {wizardStep > 1 && (
                    <button type="button" className="btn btn-secondary" onClick={() => setWizardStep((s) => (s - 1) as 1 | 2 | 3 | 4)}>
                      ← Back
                    </button>
                  )}
                  <button type="button" className="btn btn-secondary" onClick={closeModals}>Cancel</button>
                  {wizardStep < 3 ? (
                    <button type="button" className="btn btn-primary" onClick={handleWizardNext}>
                      Continue →
                    </button>
                  ) : (
                    <button type="submit" form="wizard-final-form" className="btn btn-primary" disabled={submitting}>
                      {submitting && <span className="spinner" />}
                      <span>{submitting ? 'Onboarding...' : 'Complete Onboarding'}</span>
                    </button>
                  )}
                </>
              ) : (
                <button type="button" className="btn btn-primary" onClick={closeModals}>
                  Done
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Standalone Create Account Modal */}
      {showAccountModal && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) closeModals(); }}>
          <div className="modal-card" style={{ maxWidth: 440 }}>
            <div className="modal-header">
              <h3>Open Bank Account</h3>
              <button type="button" className="close-btn" onClick={closeModals}>✕</button>
            </div>
            <form onSubmit={handleCreateAccountSubmit} noValidate>
              <div className="modal-body">
                {accountModalError && <div className="modal-alert-danger">{accountModalError}</div>}
                <p style={{ marginBottom: 16, fontSize: 14 }}>
                  Opening primary account for: <strong>{selectedCustomer?.fullName}</strong>
                </p>
                <div className="form-group">
                  <label htmlFor="standaloneDeposit">Initial Deposit Amount (₹)</label>
                  <input
                    id="standaloneDeposit"
                    type="number"
                    step="0.01"
                    className="form-control"
                    value={standaloneDeposit}
                    onChange={(e) => setStandaloneDeposit(e.target.value)}
                  />
                  {submittedAccount && (standaloneDeposit === '' || Number(standaloneDeposit) < 0) && (
                    <div className="error-message">Initial deposit cannot be negative.</div>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModals}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Opening...' : 'Open Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Customer Modal */}
      {showEditModal && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) closeModals(); }}>
          <div className="modal-card" style={{ maxWidth: 460 }}>
            <div className="modal-header">
              <h3>Edit Customer Details</h3>
              <button type="button" className="close-btn" onClick={closeModals}>✕</button>
            </div>
            <form onSubmit={handleEditSubmit} noValidate>
              <div className="modal-body">
                {editError && <div className="modal-alert-danger">{editError}</div>}
                <div className="form-group">
                  <label htmlFor="edit-name">Full Name</label>
                  <input id="edit-name" className="form-control" value={editFullName} onChange={(e) => setEditFullName(e.target.value)} />
                </div>
                <div className="form-group">
                  <label htmlFor="edit-phone">Phone (10-15 digits)</label>
                  <input id="edit-phone" className="form-control" value={editPhone} onChange={(e) => setEditPhone(e.target.value)} />
                </div>
                <div className="form-group">
                  <label htmlFor="edit-address">Address</label>
                  <textarea id="edit-address" rows={3} className="form-control" value={editAddress} onChange={(e) => setEditAddress(e.target.value)} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModals}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
