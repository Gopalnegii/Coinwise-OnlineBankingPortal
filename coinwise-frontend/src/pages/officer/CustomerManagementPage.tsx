import React, { useEffect, useState } from 'react';
import { ApiError } from '../../api/client';
import { bankAccountApi, customerApi } from '../../api/services';
import { EmptyState, PasswordStrengthMeter, TableSkeleton } from '../../components/UiFeedback';
import type { CustomerResponse } from '../../types/api';
import { formatAmount } from '../../utils/format';

export const CustomerManagementPage: React.FC = () => {
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [alertMessage, setAlertMessage] = useState('');
  const [alertType, setAlertType] = useState<'success' | 'danger'>('success');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Create Customer Form
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [address, setAddress] = useState('');
  const [submittedCustomer, setSubmittedCustomer] = useState(false);
  const [customerModalError, setCustomerModalError] = useState('');

  // Create Account Form
  const [initialDeposit, setInitialDeposit] = useState('0.00');
  const [submittedAccount, setSubmittedAccount] = useState(false);
  const [accountModalError, setAccountModalError] = useState('');

  const fetchCustomers = (query: string) => {
    setLoading(true);
    customerApi.getAll(query)
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setCustomers(res.data);
        } else {
          setCustomers([]);
        }
      })
      .catch(() => setCustomers([]))
      .finally(() => {
        setLoading(false);
        setSearching(false);
      });
  };

  useEffect(() => {
    setSearching(Boolean(searchQuery));
    const timer = setTimeout(() => {
      fetchCustomers(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const openCreateModal = () => {
    setUsername('');
    setEmail('');
    setPassword('');
    setFullName('');
    setPhone('');
    setDateOfBirth('');
    setAddress('');
    setSubmittedCustomer(false);
    setCustomerModalError('');
    setShowCreateModal(true);
  };

  const openAccountModal = (cust: CustomerResponse) => {
    setSelectedCustomer(cust);
    setInitialDeposit('0.00');
    setSubmittedAccount(false);
    setAccountModalError('');
    setShowAccountModal(true);
  };

  const closeModals = () => {
    setShowCreateModal(false);
    setShowAccountModal(false);
    setCustomerModalError('');
    setAccountModalError('');
    setSelectedCustomer(null);
  };

  useEffect(() => {
    if (!showCreateModal && !showAccountModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeModals();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showCreateModal, showAccountModal]);

  const customerErrors = {
    username: username.trim().length < 3 || username.trim().length > 50,
    email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()),
    password: password.length < 6,
    fullName: !fullName.trim() || fullName.trim().length > 100,
    phone: !/^[0-9]{10,15}$/.test(phone.trim()),
    dateOfBirth: !dateOfBirth,
    address: !address.trim() || address.trim().length > 500
  };

  const handleCreateCustomerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedCustomer(true);
    setCustomerModalError('');

    if (Object.values(customerErrors).some(Boolean)) return;

    setSubmitting(true);
    try {
      const res = await customerApi.create({
        username: username.trim(),
        email: email.trim(),
        password,
        fullName: fullName.trim(),
        phone: phone.trim(),
        dateOfBirth,
        address: address.trim()
      });
      closeModals();
      setAlertType('success');
      setAlertMessage(`Customer ${res.data.fullName} registered successfully!`);
      fetchCustomers(searchQuery);
    } catch (err) {
      setCustomerModalError(err instanceof ApiError ? err.message : 'Failed to create customer.');
    } finally {
      setSubmitting(false);
    }
  };

  const parsedDeposit = Number(initialDeposit);
  const depositInvalid = initialDeposit === '' || Number.isNaN(parsedDeposit) || parsedDeposit < 0;

  const handleCreateAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedAccount(true);
    setAccountModalError('');

    if (depositInvalid || !selectedCustomer) return;

    setSubmitting(true);
    try {
      const res = await bankAccountApi.create({
        customerId: selectedCustomer.customerId,
        initialDeposit: parsedDeposit
      });
      closeModals();
      setAlertType('success');
      setAlertMessage(`Bank account ${res.data.accountNumber} created successfully!`);
      fetchCustomers(searchQuery);
    } catch (err) {
      setAccountModalError(err instanceof ApiError ? err.message : 'Failed to create bank account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2>Customer &amp; Account Registry</h2>
          <p className="subtitle">Search, view, onboard customers and create bank accounts.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="8.5" cy="7" r="4" />
            <line x1="20" y1="8" x2="20" y2="14" /><line x1="23" y1="11" x2="17" y2="11" />
          </svg>
          <span>Onboard New Customer</span>
        </button>
      </div>

      {alertMessage && (
        <div className={`alert ${alertType === 'success' ? 'alert-success' : 'alert-danger'}`}>
          {alertMessage}
        </div>
      )}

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
                placeholder="Realtime search by name, email, phone or account..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button type="button" className="clear-btn" onClick={() => setSearchQuery('')}>✕</button>
              )}
            </div>
            {searching && <span className="search-indicator">Searching DB...</span>}
          </div>

          <div className="record-count">
            Total Customers Found: <strong>{customers.length}</strong>
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={5} cols={8} />
        ) : customers.length === 0 ? (
          <EmptyState
            title={searchQuery ? `No customers match "${searchQuery}"` : 'No customers registered yet'}
            description={searchQuery ? 'Try a different name, email, phone, or account number.' : 'Onboard your first customer to get started.'}
            action={
              searchQuery ? (
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSearchQuery('')}>
                  Clear Search
                </button>
              ) : (
                <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
                  Onboard Customer
                </button>
              )
            }
          />
        ) : (
          <div className="table-responsive">
            <table className="data-table">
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
                {customers.map((cust) => (
                  <tr key={cust.customerId}>
                    <td className="font-mono">#{cust.customerId}</td>
                    <td><strong>{cust.fullName}</strong></td>
                    <td>{cust.username}</td>
                    <td>{cust.email}</td>
                    <td>{cust.phone}</td>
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
                      {!cust.accountNumber ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-xs"
                          onClick={() => openAccountModal(cust)}
                        >
                          + Create Account
                        </button>
                      ) : (
                        <span className="badge badge-success">{cust.accountStatus || 'ACTIVE'}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showCreateModal && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModals();
          }}
        >
          <div className="modal-card">
            <div className="modal-header">
              <h3>Onboard New Customer</h3>
              <button type="button" className="close-btn" onClick={closeModals}>✕</button>
            </div>

            <form onSubmit={handleCreateCustomerSubmit} noValidate>
              <div className="modal-body">
                {customerModalError && <div className="modal-alert-danger">{customerModalError}</div>}

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="cust-username">Username</label>
                    <input
                      id="cust-username"
                      type="text"
                      className="form-control"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="john.doe"
                    />
                    {submittedCustomer && customerErrors.username && (
                      <div className="error-message">3-50 characters required.</div>
                    )}
                  </div>
                  <div className="form-group">
                    <label htmlFor="cust-email">Email</label>
                    <input
                      id="cust-email"
                      type="email"
                      className="form-control"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="john@email.com"
                    />
                    {submittedCustomer && customerErrors.email && (
                      <div className="error-message">Valid email required.</div>
                    )}
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="cust-password">Initial Password</label>
                  <input
                    id="cust-password"
                    type="password"
                    className="form-control"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                  />
                  <PasswordStrengthMeter password={password} />
                  {submittedCustomer && customerErrors.password && (
                    <div className="error-message">Minimum 6 characters.</div>
                  )}
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="cust-fullName">Full Name</label>
                    <input
                      id="cust-fullName"
                      type="text"
                      className="form-control"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="John Doe"
                    />
                    {submittedCustomer && customerErrors.fullName && (
                      <div className="error-message">Full name is required.</div>
                    )}
                  </div>
                  <div className="form-group">
                    <label htmlFor="cust-phone">Phone (10-15 digits)</label>
                    <input
                      id="cust-phone"
                      type="text"
                      className="form-control"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="9876543210"
                    />
                    {submittedCustomer && customerErrors.phone && (
                      <div className="error-message">10 to 15 digits required.</div>
                    )}
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="cust-dob">Date of Birth</label>
                    <input
                      id="cust-dob"
                      type="date"
                      className="form-control"
                      value={dateOfBirth}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                    />
                    {submittedCustomer && customerErrors.dateOfBirth && (
                      <div className="error-message">Date of birth in the past required.</div>
                    )}
                  </div>
                  <div className="form-group">
                    <label htmlFor="cust-address">Address</label>
                    <input
                      id="cust-address"
                      type="text"
                      className="form-control"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="123 Street, City"
                    />
                    {submittedCustomer && customerErrors.address && (
                      <div className="error-message">Address is required.</div>
                    )}
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModals}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  <span>{submitting ? 'Onboarding...' : 'Create Customer'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAccountModal && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModals();
          }}
        >
          <div className="modal-card">
            <div className="modal-header">
              <h3>Create Bank Account</h3>
              <button type="button" className="close-btn" onClick={closeModals}>✕</button>
            </div>

            <form onSubmit={handleCreateAccountSubmit} noValidate>
              <div className="modal-body">
                {accountModalError && <div className="modal-alert-danger">{accountModalError}</div>}

                <p style={{ marginBottom: 16, fontSize: 14 }}>
                  Opening single primary bank account for: <strong>{selectedCustomer?.fullName}</strong>
                </p>

                <div className="form-group">
                  <label htmlFor="initialDeposit">Initial Deposit Amount (₹)</label>
                  <input
                    id="initialDeposit"
                    type="number"
                    step="0.01"
                    className="form-control"
                    value={initialDeposit}
                    onChange={(e) => setInitialDeposit(e.target.value)}
                    placeholder="0.00"
                  />
                  {submittedAccount && depositInvalid && (
                    <div className="error-message">Initial deposit cannot be negative.</div>
                  )}
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModals}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  <span>{submitting ? 'Opening Account...' : 'Open Account'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
