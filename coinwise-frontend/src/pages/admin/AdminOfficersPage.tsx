import React, { useEffect, useState } from 'react';
import { ApiError } from '../../api/client';
import { officerApi } from '../../api/services';
import { EmptyState, PasswordStrengthMeter, TableSkeleton } from '../../components/UiFeedback';
import type { UserResponse } from '../../types/api';
import { formatDateTime } from '../../utils/format';

export const AdminOfficersPage: React.FC = () => {
  const [officers, setOfficers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [modalErrorMessage, setModalErrorMessage] = useState('');
  const [pageAlertMessage, setPageAlertMessage] = useState('');

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const fetchOfficers = (query: string) => {
    setLoading(true);
    officerApi.getAll(query)
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setOfficers(res.data);
        } else {
          setOfficers([]);
        }
      })
      .catch(() => setOfficers([]))
      .finally(() => {
        setLoading(false);
        setSearching(false);
      });
  };

  useEffect(() => {
    setSearching(Boolean(searchQuery));
    const timer = setTimeout(() => {
      fetchOfficers(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const usernameError = !username.trim()
    ? 'Username is required.'
    : username.trim().length < 3
      ? 'Must be at least 3 characters.'
      : '';

  const emailError = !email.trim()
    ? 'Email is required.'
    : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ? 'Must be a valid email address.'
      : '';

  const passwordError = !password
    ? 'Password is required.'
    : password.length < 6
      ? 'Must be at least 6 characters.'
      : '';

  const openCreateModal = () => {
    setUsername('');
    setEmail('');
    setPassword('');
    setSubmitted(false);
    setModalErrorMessage('');
    setShowCreateModal(true);
  };

  const closeModal = () => {
    setShowCreateModal(false);
    setModalErrorMessage('');
  };

  useEffect(() => {
    if (!showCreateModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showCreateModal]);

  const handleCreateOfficerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setModalErrorMessage('');

    if (usernameError || emailError || passwordError) return;

    setSubmitting(true);
    try {
      const res = await officerApi.create({
        username: username.trim(),
        email: email.trim(),
        password
      });
      closeModal();
      setPageAlertMessage(`Bank Officer '${res.data.username}' provisioned successfully!`);
      fetchOfficers(searchQuery);
    } catch (err) {
      setModalErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Failed to create Bank Officer. Please check credentials.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h2>Bank Officer Management</h2>
          <p className="subtitle">Super Admin control center to provision and search Bank Officer credentials.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="8.5" cy="7" r="4" />
            <line x1="20" y1="8" x2="20" y2="14" /><line x1="23" y1="11" x2="17" y2="11" />
          </svg>
          <span>Provision Bank Officer</span>
        </button>
      </div>

      {pageAlertMessage && <div className="alert alert-success">{pageAlertMessage}</div>}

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
                placeholder="Realtime search by username or email..."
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
            Total Officers Found: <strong>{officers.length}</strong>
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={4} cols={6} />
        ) : officers.length === 0 ? (
          <EmptyState
            title={searchQuery ? `No officers match "${searchQuery}"` : 'No bank officers provisioned yet'}
            description={searchQuery ? 'Try a different username or email address.' : 'Provision your first bank officer account.'}
            action={
              searchQuery ? (
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSearchQuery('')}>
                  Clear Search
                </button>
              ) : (
                <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
                  Provision Officer
                </button>
              )
            }
          />
        ) : (
          <div className="table-responsive">
            <table className="data-table">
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
                {officers.map((off) => (
                  <tr key={off.userId}>
                    <td className="font-mono">#{off.userId}</td>
                    <td><strong>{off.username}</strong></td>
                    <td>{off.email}</td>
                    <td><span className="badge badge-neutral">{off.role}</span></td>
                    <td><span className="badge badge-success">{off.status}</span></td>
                    <td>{formatDateTime(off.createdAt)}</td>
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
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="modal-card" style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <h3>Provision Bank Officer</h3>
              <button type="button" className="close-btn" onClick={closeModal}>✕</button>
            </div>

            <form onSubmit={handleCreateOfficerSubmit} noValidate>
              <div className="modal-body">
                {modalErrorMessage && <div className="modal-alert-danger">{modalErrorMessage}</div>}

                <div className="form-group">
                  <label htmlFor="officerUsername">Username</label>
                  <input
                    id="officerUsername"
                    type="text"
                    className={`form-control${submitted && usernameError ? ' is-invalid' : ''}`}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. officer3"
                  />
                  {submitted && usernameError && <div className="error-message">{usernameError}</div>}
                </div>

                <div className="form-group">
                  <label htmlFor="officerEmail">Email Address</label>
                  <input
                    id="officerEmail"
                    type="email"
                    className={`form-control${submitted && emailError ? ' is-invalid' : ''}`}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. officer3@coinwise.com"
                  />
                  {submitted && emailError && <div className="error-message">{emailError}</div>}
                </div>

                <div className="form-group">
                  <label htmlFor="officerPassword">Initial Password</label>
                  <input
                    id="officerPassword"
                    type="password"
                    className={`form-control${submitted && passwordError ? ' is-invalid' : ''}`}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                  />
                  <PasswordStrengthMeter password={password} />
                  {submitted && passwordError && <div className="error-message">{passwordError}</div>}
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal} disabled={submitting}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  <span>{submitting ? 'Provisioning...' : 'Provision Officer'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
