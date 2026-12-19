import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { authApi } from '../../api/services';
import { AuthBrandPanel } from '../../components/AuthBrandPanel';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sentMessage, setSentMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const emailError = !email.trim()
    ? 'Registered email address is required.'
    : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ? 'Please enter a valid email address.'
      : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setErrorMessage('');
    setSentMessage('');

    if (emailError) return;

    setLoading(true);
    try {
      const res = await authApi.forgotPassword(email.trim());
      setSentMessage(
        res.message || 'If an active account exists with that email, a password reset link has been sent.'
      );
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Unable to process your request right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-split">
      <AuthBrandPanel />

      <div className="auth-form-panel">
        <div className="auth-form-box">
          <div className="auth-form-header">
            <h1>Reset your password</h1>
            <p>Enter your registered email and we will send you a secure one-time reset link.</p>
          </div>

          {errorMessage && (
            <div className="alert alert-danger" style={{ marginBottom: 18, fontSize: 13 }}>
              {errorMessage}
            </div>
          )}

          {sentMessage ? (
            <div className="alert alert-success" style={{ fontSize: 13.5, lineHeight: 1.55 }}>
              <strong>Check your inbox.</strong> {sentMessage}
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="reset-email">Registered Email Address</label>
                <input
                  id="reset-email"
                  type="email"
                  className={`form-control${submitted && emailError ? ' is-invalid' : ''}`}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@email.com"
                  autoComplete="email"
                />
                {submitted && emailError && <div className="error-message">{emailError}</div>}
              </div>

              <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
                {loading && <span className="spinner" />}
                <span>{loading ? 'Sending reset link...' : 'Send reset link'}</span>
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
