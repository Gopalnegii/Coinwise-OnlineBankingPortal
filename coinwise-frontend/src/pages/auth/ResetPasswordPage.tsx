import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { authApi } from '../../api/services';
import { AuthBrandPanel } from '../../components/AuthBrandPanel';
import { PasswordStrengthMeter } from '../../components/UiFeedback';

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [tokenAlreadyUsed, setTokenAlreadyUsed] = useState(false);
  const [isNetworkError, setIsNetworkError] = useState(false);

  const passwordError = !newPassword
    ? 'New password is required.'
    : newPassword.length < 6
      ? 'Password must be at least 6 characters.'
      : '';

  const confirmError = !confirmPassword
    ? 'Please confirm your new password.'
    : confirmPassword !== newPassword
      ? 'Passwords do not match.'
      : '';

  const submitReset = async () => {
    setSubmitted(true);
    setErrorMessage('');
    setTokenAlreadyUsed(false);
    setIsNetworkError(false);

    if (!token) {
      setErrorMessage('Missing password reset token. Please use the link sent to your email.');
      return;
    }

    if (passwordError || confirmError) return;

    setLoading(true);
    try {
      const res = await authApi.resetPassword(token, newPassword);
      setSuccessMessage(res.message || 'Your password has been updated successfully.');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
        const lower = err.message.toLowerCase();
        if (lower.includes('already been used') || lower.includes('expired')) {
          setTokenAlreadyUsed(true);
        }
      } else {
        // Keep form & token intact so connectivity hiccups are never a dead end
        setIsNetworkError(true);
        setErrorMessage('Connection interrupted. Your link is still valid — please retry.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitReset();
  };

  return (
    <div className="auth-split">
      <AuthBrandPanel />

      <div className="auth-form-panel">
        <div className="auth-form-box">
          <div className="auth-form-header">
            <h1>Set your password</h1>
            <p>Create a strong password for your Coinwise account. This link stays valid until saved.</p>
          </div>

          {!token && !successMessage && (
            <div className="alert alert-danger" style={{ marginBottom: 18, fontSize: 13 }}>
              This reset link is invalid or missing its token. Please request a new reset email.
            </div>
          )}

          {errorMessage && (
            <div className="alert alert-danger" style={{ marginBottom: 18, fontSize: 13, lineHeight: 1.5 }}>
              <div>{errorMessage}</div>
              {tokenAlreadyUsed && (
                <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
                  <Link to="/login" className="btn btn-primary btn-xs">
                    Sign in with new password
                  </Link>
                  <Link to="/forgot-password" className="btn btn-secondary btn-xs">
                    Request new link
                  </Link>
                </div>
              )}
              {isNetworkError && (
                <div style={{ marginTop: 10 }}>
                  <button type="button" className="btn btn-primary btn-xs" onClick={submitReset} disabled={loading}>
                    Retry now
                  </button>
                </div>
              )}
            </div>
          )}

          {successMessage ? (
            <div>
              <div className="alert alert-success" style={{ marginBottom: 20, fontSize: 13.5 }}>
                {successMessage}
              </div>
              <Link to="/login" className="btn btn-primary btn-block">
                Continue to sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="new-password">New Password</label>
                <div className="password-input-wrapper">
                  <input
                    id="new-password"
                    type={showPassword ? 'text' : 'password'}
                    className={`form-control${submitted && passwordError ? ' is-invalid' : ''}`}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="btn-toggle-pw"
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                <PasswordStrengthMeter password={newPassword} />
                {submitted && passwordError && <div className="error-message">{passwordError}</div>}
              </div>

              <div className="form-group">
                <label htmlFor="confirm-password">Confirm New Password</label>
                <input
                  id="confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  className={`form-control${submitted && confirmError ? ' is-invalid' : ''}`}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  autoComplete="new-password"
                />
                {submitted && confirmError && <div className="error-message">{confirmError}</div>}
              </div>

              <button type="submit" className="btn btn-primary btn-block" disabled={loading || !token}>
                {loading && <span className="spinner" />}
                <span>{loading ? 'Updating password...' : isNetworkError ? 'Retry & save password' : 'Update password'}</span>
              </button>
            </form>
          )}

          <Link to="/login" className="auth-back-link">
            ← Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
};
