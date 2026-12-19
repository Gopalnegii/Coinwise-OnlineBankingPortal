import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { applicationApi } from '../../api/services';
import { AuthBrandPanel } from '../../components/AuthBrandPanel';
import type { AccountApplicationResponse } from '../../types/api';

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

export const OpenAccountPage: React.FC = () => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fullName, setFullName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [address, setAddress] = useState('');
  const [kycIdType, setKycIdType] = useState('PAN');
  const [kycIdNumber, setKycIdNumber] = useState('');
  const [initialDeposit, setInitialDeposit] = useState('1000');

  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [receipt, setReceipt] = useState<AccountApplicationResponse | null>(null);

  const step1Valid =
    fullName.trim().length > 0 &&
    username.trim().length >= 3 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) &&
    /^[0-9]{10,15}$/.test(phone.trim()) &&
    isAtLeast18(dateOfBirth) &&
    address.trim().length > 0;

  const step2Valid =
    kycIdNumber.trim().length >= 4 &&
    !Number.isNaN(Number(initialDeposit)) &&
    Number(initialDeposit) >= 0;

  const handleNext = () => {
    setSubmitted(true);
    setErrorMessage('');
    if (!step1Valid) return;
    setSubmitted(false);
    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setErrorMessage('');
    if (!step2Valid) return;

    setLoading(true);
    try {
      const res = await applicationApi.submit({
        username: username.trim(),
        email: email.trim(),
        fullName: fullName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        dateOfBirth,
        kycIdType,
        kycIdNumber: kycIdNumber.trim(),
        initialDeposit: Number(initialDeposit) || 0
      });
      if (res.success && res.data) {
        setReceipt(res.data);
        setStep(3);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError ? err.message : 'Unable to submit application. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-split">
      <AuthBrandPanel />

      <div className="auth-form-panel">
        <div className="auth-form-box" style={{ maxWidth: 480 }}>
          <div className="auth-form-header">
            <h1>Open an account</h1>
            <p>Apply online in two quick steps. A bank officer reviews every application.</p>
          </div>

          <div className="transfer-stepper" style={{ marginBottom: 22 }}>
            <div className={`step-item${step === 1 ? ' active' : ' done'}`}>
              <span className="step-circle">{step > 1 ? '✓' : '1'}</span>
              <span>Personal</span>
            </div>
            <div className={`step-line${step > 1 ? ' done' : ''}`} />
            <div className={`step-item${step === 2 ? ' active' : step > 2 ? ' done' : ''}`}>
              <span className="step-circle">{step > 2 ? '✓' : '2'}</span>
              <span>KYC</span>
            </div>
            <div className={`step-line${step > 2 ? ' done' : ''}`} />
            <div className={`step-item${step === 3 ? ' active' : ''}`}>
              <span className="step-circle">3</span>
              <span>Done</span>
            </div>
          </div>

          {errorMessage && (
            <div className="alert alert-danger" style={{ marginBottom: 18, fontSize: 13 }}>
              {errorMessage}
            </div>
          )}

          {step === 1 && (
            <div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="app-fullname">Full Name</label>
                  <input
                    id="app-fullname"
                    className="form-control"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Priya Sharma"
                  />
                  {submitted && !fullName.trim() && <div className="error-message">Full name is required.</div>}
                </div>
                <div className="form-group">
                  <label htmlFor="app-dob">Date of Birth (18+)</label>
                  <input
                    id="app-dob"
                    type="date"
                    className="form-control"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                  />
                  {submitted && !isAtLeast18(dateOfBirth) && (
                    <div className="error-message">Must be at least 18 years old.</div>
                  )}
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="app-username">Preferred Username</label>
                  <input
                    id="app-username"
                    className="form-control"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="priya.sharma"
                  />
                  {submitted && username.trim().length < 3 && (
                    <div className="error-message">Minimum 3 characters.</div>
                  )}
                </div>
                <div className="form-group">
                  <label htmlFor="app-phone">Phone (10-15 digits)</label>
                  <input
                    id="app-phone"
                    className="form-control"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                  />
                  {submitted && !/^[0-9]{10,15}$/.test(phone.trim()) && (
                    <div className="error-message">Enter 10 to 15 digits.</div>
                  )}
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="app-email">Email Address</label>
                <input
                  id="app-email"
                  type="email"
                  className="form-control"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="priya@gmail.com"
                />
                {submitted && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && (
                  <div className="error-message">Valid email required.</div>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="app-address">Residential Address</label>
                <input
                  id="app-address"
                  className="form-control"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street, City, State, PIN"
                />
                {submitted && !address.trim() && <div className="error-message">Address is required.</div>}
              </div>

              <button type="button" className="btn btn-primary btn-block" onClick={handleNext}>
                Continue to KYC →
              </button>
            </div>
          )}

          {step === 2 && (
            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="app-kyc-type">Government ID Type</label>
                <select
                  id="app-kyc-type"
                  className="form-control"
                  value={kycIdType}
                  onChange={(e) => setKycIdType(e.target.value)}
                >
                  <option value="PAN">PAN Card</option>
                  <option value="AADHAAR">Aadhaar Card</option>
                  <option value="PASSPORT">Passport</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="app-kyc-num">ID Number (only last 4 digits stored)</label>
                <input
                  id="app-kyc-num"
                  className="form-control font-mono"
                  value={kycIdNumber}
                  onChange={(e) => setKycIdNumber(e.target.value)}
                  placeholder={kycIdType === 'PAN' ? 'ABCDE1234F' : kycIdType === 'AADHAAR' ? '123456789012' : 'A1234567'}
                />
                {submitted && kycIdNumber.trim().length < 4 && (
                  <div className="error-message">Enter at least 4 characters.</div>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="app-deposit">Requested Opening Deposit (₹)</label>
                <input
                  id="app-deposit"
                  type="number"
                  step="0.01"
                  min="0"
                  className="form-control"
                  value={initialDeposit}
                  onChange={(e) => setInitialDeposit(e.target.value)}
                />
                {submitted && (Number.isNaN(Number(initialDeposit)) || Number(initialDeposit) < 0) && (
                  <div className="error-message">Deposit cannot be negative.</div>
                )}
              </div>

              <div className="confirm-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setStep(1)}>
                  ← Back
                </button>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading && <span className="spinner" />}
                  <span>{loading ? 'Submitting...' : 'Submit Application'}</span>
                </button>
              </div>
            </form>
          )}

          {step === 3 && receipt && (
            <div>
              <div className="alert alert-success" style={{ marginBottom: 18, fontSize: 13.5, lineHeight: 1.55 }}>
                <strong>Application Received!</strong> Reference <span className="font-mono">APP-{receipt.applicationId}</span> is now pending officer review. Once approved, we&apos;ll email a <strong>Set Password</strong> link to <strong>{receipt.email}</strong>.
              </div>
              <Link to="/login" className="btn btn-primary btn-block">
                Return to Sign In
              </Link>
            </div>
          )}

          {step !== 3 && (
            <Link to="/login" className="auth-back-link">
              ← Already have an account? Sign in
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};
