import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, wakeUpServer } from '../../api/client';
import { AuthBrandPanel } from '../../components/AuthBrandPanel';
import { getDashboardPath, useAuth } from '../../context/AuthContext';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [slowWakeMessage, setSlowWakeMessage] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    wakeUpServer();
  }, []);

  const usernameError = !username.trim()
    ? 'Username or email is required.'
    : username.trim().length < 3
      ? 'Must be at least 3 characters.'
      : '';

  const passwordError = !password
    ? 'Password is required.'
    : password.length < 6
      ? 'Password must be at least 6 characters.'
      : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setErrorMessage('');
    setSlowWakeMessage(false);

    if (usernameError || passwordError) return;

    setLoading(true);
    const wakeTimer = window.setTimeout(() => {
      setSlowWakeMessage(true);
    }, 3000);

    try {
      const userData = await login({ username: username.trim(), password });
      navigate(getDashboardPath(userData.role), { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(
          err.status === 401 && !err.message
            ? 'Invalid username or password.'
            : err.message
        );
      } else {
        setErrorMessage('Unable to connect to Coinwise server. Please try again.');
      }
    } finally {
      window.clearTimeout(wakeTimer);
      setSlowWakeMessage(false);
      setLoading(false);
    }
  };

  return (
    <div className="auth-split">
      <AuthBrandPanel />

      <div className="auth-form-panel">
        <div className="auth-form-box">
          <div className="auth-form-header">
            <h1>Sign in</h1>
            <p>Access your Coinwise account securely.</p>
          </div>

          {errorMessage && (
            <div className="alert alert-danger" style={{ marginBottom: 18, fontSize: 13 }}>
              {errorMessage}
            </div>
          )}

          {loading && slowWakeMessage && (
            <div className="alert alert-info" style={{ marginBottom: 18, fontSize: 13 }}>
              Waking up server, please wait (~30s)...
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="username">Username or Email</label>
              <input
                id="username"
                type="text"
                className={`form-control${submitted && usernameError ? ' is-invalid' : ''}`}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="name@company.com"
                autoComplete="username"
              />
              {submitted && usernameError && <div className="error-message">{usernameError}</div>}
            </div>

            <div className="form-group">
              <div className="label-row">
                <label htmlFor="password">Password</label>
                <Link to="/forgot-password" className="link-subtle">
                  Forgot password?
                </Link>
              </div>
              <div className="password-input-wrapper">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className={`form-control${submitted && passwordError ? ' is-invalid' : ''}`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="btn-toggle-pw"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {submitted && passwordError && <div className="error-message">{passwordError}</div>}
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
              {loading && <span className="spinner" />}
              <span>{loading ? 'Signing in...' : 'Sign in'}</span>
            </button>
          </form>

          <div className="demo-autofill">
            <div className="demo-autofill-label">Demo Accounts</div>
            <div className="demo-autofill-btns">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setUsername('john.doe');
                  setPassword('Customer@123');
                  setErrorMessage('');
                }}
              >
                Customer
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setUsername('officer1');
                  setPassword('Officer@123');
                  setErrorMessage('');
                }}
              >
                Bank Officer
              </button>
            </div>
          </div>

          <div className="login-footer" style={{ marginTop: 22, paddingTop: 14 }}>
            <p>
              New to Coinwise?{' '}
              <Link to="/open-account" className="link-subtle">
                Open an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
