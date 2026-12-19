import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError, wakeUpServer } from '../../api/client';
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
    // Silently wake up free-tier Render backend while the user types credentials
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

    if (usernameError || passwordError) {
      return;
    }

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
    <div className="login-wrapper">
      <div className="login-card">
        <div className="brand-header">
          <div className="logo-icon">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v4M12 14v4M16 14v4" />
            </svg>
          </div>
          <h1>COINWISE</h1>
          <p className="subtitle">SECURE ONLINE BANKING PORTAL</p>
        </div>

        {errorMessage && (
          <div className="alert alert-danger" style={{ marginBottom: 20, textAlign: 'center', fontSize: 13 }}>
            {errorMessage}
          </div>
        )}

        {loading && slowWakeMessage && (
          <div className="alert alert-info" style={{ marginBottom: 20, textAlign: 'center', fontSize: 13 }}>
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
              placeholder="Enter username or email"
              autoComplete="username"
            />
            {submitted && usernameError && <div className="error-message">{usernameError}</div>}
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <div className="password-input-wrapper">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                className={`form-control${submitted && passwordError ? ' is-invalid' : ''}`}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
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
            <span>{loading ? 'Signing In...' : 'Log On'}</span>
          </button>
        </form>

        <div className="demo-autofill">
          <div className="demo-autofill-label">Quick Demo Access</div>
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
              Fill Customer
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
              Fill Officer
            </button>
          </div>
        </div>

        <div className="login-footer">
          <p>By logging in, you agree to our Terms of Use and Security Policy.</p>
        </div>
      </div>
    </div>
  );
};
