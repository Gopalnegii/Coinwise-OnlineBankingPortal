import React, { useEffect, useState } from 'react';
import { ApiError } from '../../api/client';
import { customerApi } from '../../api/services';
import type { CustomerResponse } from '../../types/api';
import { formatDate } from '../../utils/format';

export const CustomerProfilePage: React.FC = () => {
  const [profile, setProfile] = useState<CustomerResponse | null>(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    customerApi.getMyProfile().then((res) => {
      if (res.success && res.data) {
        setProfile(res.data);
        setFullName(res.data.fullName);
        setPhone(res.data.phone);
        setAddress(res.data.address);
      }
    }).catch(() => {});
  }, []);

  const fullNameError = !fullName.trim()
    ? 'Full name is required.'
    : fullName.trim().length > 100
      ? 'Cannot exceed 100 characters.'
      : '';

  const phoneError = !phone.trim()
    ? 'Phone is required.'
    : !/^[0-9]{10,15}$/.test(phone.trim())
      ? 'Must be between 10 and 15 digits.'
      : '';

  const addressError = !address.trim()
    ? 'Address is required.'
    : address.trim().length > 500
      ? 'Cannot exceed 500 characters.'
      : '';

  const isInvalid = Boolean(fullNameError || phoneError || addressError);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setSuccessMessage('');
    setErrorMessage('');

    if (isInvalid) return;

    setLoading(true);
    try {
      const res = await customerApi.updateMyProfile({
        fullName: fullName.trim(),
        phone: phone.trim(),
        address: address.trim()
      });
      if (res.success && res.data) {
        setProfile(res.data);
        setSuccessMessage('Your profile was updated successfully.');
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to update profile. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="profile-container">
      <div className="page-header">
        <div>
          <h2>My Profile</h2>
          <p className="subtitle">View and update your personal contact information.</p>
        </div>
      </div>

      {successMessage && <div className="alert alert-success">{successMessage}</div>}
      {errorMessage && <div className="alert alert-danger">{errorMessage}</div>}

      <div className="profile-grid">
        <div className="card">
          <div className="card-header">
            <h3>Personal Information</h3>
            <span className="badge badge-neutral">CUSTOMER</span>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label>Username (System Immutable)</label>
              <input type="text" className="form-control disabled-input" value={profile?.username || ''} disabled />
            </div>

            <div className="form-group">
              <label>Email Address (System Immutable)</label>
              <input type="email" className="form-control disabled-input" value={profile?.email || ''} disabled />
            </div>

            <div className="form-group">
              <label htmlFor="fullName">Full Name</label>
              <input
                id="fullName"
                type="text"
                className={`form-control${submitted && fullNameError ? ' is-invalid' : ''}`}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
              {submitted && fullNameError && <div className="error-message">{fullNameError}</div>}
            </div>

            <div className="form-group">
              <label htmlFor="phone">Phone Number</label>
              <input
                id="phone"
                type="text"
                className={`form-control${submitted && phoneError ? ' is-invalid' : ''}`}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              {submitted && phoneError && <div className="error-message">{phoneError}</div>}
            </div>

            <div className="form-group">
              <label htmlFor="address">Address</label>
              <textarea
                id="address"
                rows={3}
                className={`form-control${submitted && addressError ? ' is-invalid' : ''}`}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
              {submitted && addressError && <div className="error-message">{addressError}</div>}
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={loading || isInvalid}>
                {loading && <span className="spinner" />}
                <span>{loading ? 'Saving Changes...' : 'Save Profile'}</span>
              </button>
            </div>
          </form>
        </div>

        <div>
          <div className="card meta-card">
            <h4>Account Status</h4>
            <div className="meta-row">
              <span className="label">Date of Birth</span>
              <span className="val">{formatDate(profile?.dateOfBirth)}</span>
            </div>
            <div className="meta-row">
              <span className="label">Registered On</span>
              <span className="val">{formatDate(profile?.createdAt)}</span>
            </div>
            <div className="meta-row">
              <span className="label">Customer ID</span>
              <span className="val font-mono">#{profile?.customerId}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
