import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { bankAccountApi, transferApi } from '../../api/services';
import { useToast } from '../../context/ToastContext';
import type { AccountLookupResponse, AccountResponse, TransactionResponse } from '../../types/api';
import { formatAmount, formatDateTime } from '../../utils/format';

type Step = 'FORM' | 'VERIFY' | 'RECEIPT';

const PRESET_AMOUNTS = [500, 1000, 5000];
const RESEND_COOLDOWN_SECONDS = 45;

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `cw-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const FundTransferPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [myAccount, setMyAccount] = useState<AccountResponse | null>(null);
  const [step, setStep] = useState<Step>('FORM');
  const [receiverAccountNumber, setReceiverAccountNumber] = useState('');
  const [verifiedReceiver, setVerifiedReceiver] = useState<AccountLookupResponse | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [receipt, setReceipt] = useState<TransactionResponse | null>(null);

  // OTP state
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [maskedEmail, setMaskedEmail] = useState('');
  const [emailDelivered, setEmailDelivered] = useState(true);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const otpInputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const loadAccount = () => {
    bankAccountApi.getMyAccount().then((res) => {
      if (res.success && res.data) setMyAccount(res.data);
    }).catch(() => {});
  };

  useEffect(() => {
    loadAccount();
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const receiverError = !receiverAccountNumber.trim()
    ? 'Receiver account number is required.'
    : receiverAccountNumber.trim().length > 20
      ? 'Account number cannot exceed 20 characters.'
      : '';

  const parsedAmount = Number(amount);
  const exceedsBalance = Boolean(
    myAccount && amount && !Number.isNaN(parsedAmount) && parsedAmount > myAccount.balance
  );
  const amountError = !amount
    ? 'Amount is required.'
    : Number.isNaN(parsedAmount) || parsedAmount < 0.01
      ? 'Amount must be greater than zero (minimum ₹0.01).'
      : exceedsBalance
        ? `Insufficient balance. Available: ₹${formatAmount(myAccount?.balance)}.`
        : '';

  const descriptionError = description.length > 255
    ? 'Description cannot exceed 255 characters.'
    : '';

  const requestOtpForTransfer = async (trimmedReceiver: string, transferAmount: number) => {
    const otpRes = await transferApi.sendOtp({
      receiverAccountNumber: trimmedReceiver,
      amount: transferAmount
    });
    if (otpRes.success && otpRes.data) {
      setMaskedEmail(otpRes.data.maskedEmail);
      setEmailDelivered(otpRes.data.emailDelivered);
      setOtpDigits(['', '', '', '', '', '']);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      showToast(
        otpRes.data.emailDelivered
          ? `Verification code sent to ${otpRes.data.maskedEmail}`
          : 'OTP generated (email provider not configured on server)',
        otpRes.data.emailDelivered ? 'success' : 'info'
      );
      window.setTimeout(() => otpInputRefs.current[0]?.focus(), 80);
    }
  };

  const handleReviewAndSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setErrorMessage('');

    if (receiverError || amountError || descriptionError) return;

    const trimmedReceiver = receiverAccountNumber.trim();
    if (myAccount && trimmedReceiver.toUpperCase() === myAccount.accountNumber.toUpperCase()) {
      setErrorMessage('Sender and receiver accounts must be different.');
      return;
    }

    setVerifying(true);
    try {
      const lookupRes = await bankAccountApi.lookup(trimmedReceiver);
      if (lookupRes.success && lookupRes.data) {
        if (lookupRes.data.status !== 'ACTIVE') {
          setErrorMessage(`Receiver account is ${lookupRes.data.status}. Only active accounts can receive funds.`);
          return;
        }
        setVerifiedReceiver(lookupRes.data);
        setIdempotencyKey(createIdempotencyKey());
        await requestOtpForTransfer(trimmedReceiver, parsedAmount);
        setStep('VERIFY');
      }
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : 'Could not verify receiver account. Please check the account number.'
      );
    } finally {
      setVerifying(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resending) return;
    setResending(true);
    setErrorMessage('');
    try {
      await requestOtpForTransfer(receiverAccountNumber.trim(), parsedAmount);
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Failed to resend OTP.');
    } finally {
      setResending(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    const digitsOnly = value.replace(/\D/g, '');
    if (!digitsOnly) {
      setOtpDigits((prev) => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
      return;
    }

    // Support pasting full 6-digit code
    if (digitsOnly.length > 1) {
      const sliced = digitsOnly.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      sliced.forEach((d, i) => {
        next[i] = d;
      });
      setOtpDigits(next);
      const focusIndex = Math.min(sliced.length, 5);
      otpInputRefs.current[focusIndex]?.focus();
      return;
    }

    setOtpDigits((prev) => {
      const next = [...prev];
      next[index] = digitsOnly;
      return next;
    });
    if (index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const otpCode = otpDigits.join('');

  const handleConfirmTransfer = async () => {
    if (otpCode.length !== 6) {
      setErrorMessage('Please enter the complete 6-digit verification code.');
      return;
    }

    setLoading(true);
    setErrorMessage('');

    try {
      const res = await transferApi.initiate(
        {
          receiverAccountNumber: receiverAccountNumber.trim(),
          amount: parsedAmount,
          description: description.trim() || undefined,
          otp: otpCode
        },
        idempotencyKey
      );
      if (res.success && res.data) {
        setReceipt(res.data);
        setStep('RECEIPT');
        showToast(`₹${formatAmount(res.data.amount)} sent successfully!`, 'success');
        loadAccount();
      }
    } catch (err) {
      const msg = err instanceof ApiError
        ? err.message
        : 'Transfer failed. Please verify the OTP and your balance.';
      setErrorMessage(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setReceiverAccountNumber('');
    setVerifiedReceiver(null);
    setIdempotencyKey('');
    setAmount('');
    setDescription('');
    setOtpDigits(['', '', '', '', '', '']);
    setMaskedEmail('');
    setResendCooldown(0);
    setSubmitted(false);
    setErrorMessage('');
    setReceipt(null);
    setStep('FORM');
  };

  const stepIndex = step === 'FORM' ? 1 : step === 'VERIFY' ? 2 : 3;

  return (
    <div className="transfer-container">
      <div className="page-header">
        <div>
          <h2>Internal Fund Transfer</h2>
          <p className="subtitle">Transfer money securely with recipient verification and email OTP.</p>
        </div>
      </div>

      <div className="transfer-card card">
        <div className="transfer-stepper" aria-label="Transfer progress">
          <div className={`step-item${stepIndex === 1 ? ' active' : ' done'}`}>
            <span className="step-circle">{stepIndex > 1 ? '✓' : '1'}</span>
            <span>Details</span>
          </div>
          <div className={`step-line${stepIndex > 1 ? ' done' : ''}`} />
          <div className={`step-item${stepIndex === 2 ? ' active' : stepIndex > 2 ? ' done' : ''}`}>
            <span className="step-circle">{stepIndex > 2 ? '✓' : '2'}</span>
            <span>Verify &amp; OTP</span>
          </div>
          <div className={`step-line${stepIndex > 2 ? ' done' : ''}`} />
          <div className={`step-item${stepIndex === 3 ? ' active' : ''}`}>
            <span className="step-circle">3</span>
            <span>Receipt</span>
          </div>
        </div>

        {step === 'FORM' && (
          <div>
            <div className="sender-summary-banner">
              <div>
                <span className="label">SENDER ACCOUNT</span>
                <div className="account-num">{myAccount?.accountNumber || 'Loading...'}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span className="label">AVAILABLE BALANCE</span>
                <div className="balance">₹{formatAmount(myAccount?.balance)}</div>
              </div>
            </div>

            {errorMessage && (
              <div className="alert alert-danger" style={{ marginBottom: 20, fontSize: 13 }}>
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleReviewAndSendOtp} noValidate>
              <div className="form-group">
                <label htmlFor="receiverAccountNumber">Receiver Account Number</label>
                <input
                  id="receiverAccountNumber"
                  type="text"
                  className={`form-control font-mono${submitted && receiverError ? ' is-invalid' : ''}`}
                  value={receiverAccountNumber}
                  onChange={(e) => setReceiverAccountNumber(e.target.value)}
                  placeholder="e.g. CW1000000002"
                  maxLength={20}
                />
                {submitted && receiverError && <div className="error-message">{receiverError}</div>}
              </div>

              <div className="form-group">
                <label htmlFor="amount">Transfer Amount (₹)</label>
                <input
                  id="amount"
                  type="number"
                  step="0.01"
                  className={`form-control${(submitted && amountError) || exceedsBalance ? ' is-invalid' : ''}`}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                />
                <div className="amount-chips">
                  {PRESET_AMOUNTS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className="amount-chip"
                      onClick={() => setAmount(String(preset))}
                    >
                      ₹{preset.toLocaleString('en-IN')}
                    </button>
                  ))}
                </div>
                {myAccount && (
                  <div className={`balance-hint${exceedsBalance ? ' insufficient' : ''}`}>
                    {exceedsBalance
                      ? `Amount exceeds available balance (₹${formatAmount(myAccount.balance)})`
                      : `Available balance: ₹${formatAmount(myAccount.balance)}`}
                  </div>
                )}
                {submitted && amountError && !exceedsBalance && (
                  <div className="error-message">{amountError}</div>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="description">Description / Remark (Optional)</label>
                <input
                  id="description"
                  type="text"
                  className={`form-control${submitted && descriptionError ? ' is-invalid' : ''}`}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Project payment, rent split"
                  maxLength={255}
                />
                {submitted && descriptionError && <div className="error-message">{descriptionError}</div>}
              </div>

              <div className="form-actions">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={verifying || exceedsBalance || myAccount?.balance === 0}
                >
                  {verifying && <span className="spinner" />}
                  <span>{verifying ? 'Verifying & Sending OTP...' : 'Continue & Send OTP →'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {step === 'VERIFY' && (
          <div className="confirmation-step">
            <div className="step-title">
              <h3>Review &amp; Authorize Transfer</h3>
              <p className="subtitle">Confirm recipient details and enter the 6-digit code from your email.</p>
            </div>

            <div className="review-details-box">
              <div className="review-row">
                <span className="label">From Account</span>
                <span className="val font-mono">{myAccount?.accountNumber}</span>
              </div>
              <div className="review-row">
                <span className="label">To Account</span>
                <span className="val font-mono">{verifiedReceiver?.accountNumber || receiverAccountNumber}</span>
              </div>
              {verifiedReceiver && (
                <div className="review-row">
                  <span className="label">Verified Recipient</span>
                  <span className="val text-success">{verifiedReceiver.maskedName} ✓</span>
                </div>
              )}
              <div className="review-row">
                <span className="label">Transfer Amount</span>
                <span className="val amount-val">₹{formatAmount(parsedAmount)}</span>
              </div>
              {description.trim() && (
                <div className="review-row">
                  <span className="label">Description</span>
                  <span className="val">{description.trim()}</span>
                </div>
              )}
            </div>

            <div className="otp-section">
              <div className="otp-section-title">Email Verification Code</div>
              <div className="otp-section-sub">
                {emailDelivered
                  ? <>We sent a 6-digit code to <strong>{maskedEmail}</strong> (valid for 5 min).</>
                  : <>Email delivery is not configured yet. Please configure <code>MAILJET_API_KEY</code> and <code>MAILJET_SECRET_KEY</code> on the server.</>}
              </div>

              <div className="otp-grid">
                {otpDigits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => {
                      otpInputRefs.current[index] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    className="otp-digit"
                    value={digit}
                    onChange={(e) => handleOtpChange(index, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(index, e)}
                    aria-label={`OTP digit ${index + 1}`}
                  />
                ))}
              </div>

              <div className="otp-resend-row">
                Didn&apos;t receive the code?{' '}
                <button
                  type="button"
                  className="otp-resend-btn"
                  disabled={resendCooldown > 0 || resending}
                  onClick={handleResendOtp}
                >
                  {resending
                    ? 'Sending...'
                    : resendCooldown > 0
                      ? `Resend in ${resendCooldown}s`
                      : 'Resend code'}
                </button>
              </div>
            </div>

            {errorMessage && (
              <div className="alert alert-danger" style={{ marginBottom: 20, fontSize: 13 }}>
                {errorMessage}
              </div>
            )}

            <div className="confirm-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setStep('FORM')} disabled={loading}>
                ← Edit Details
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleConfirmTransfer}
                disabled={loading || otpCode.length !== 6}
              >
                {loading && <span className="spinner" />}
                <span>{loading ? 'Authorizing...' : 'Confirm & Send Money'}</span>
              </button>
            </div>
          </div>
        )}

        {step === 'RECEIPT' && (
          <div className="receipt-step">
            <div className="success-icon">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>

            <h3>Transfer Successful!</h3>
            <p className="subtitle">Your internal transfer has been verified and processed.</p>

            <div className="receipt-box">
              <div className="receipt-row">
                <span className="label">Transaction Reference</span>
                <span className="val font-mono">TXN-{receipt?.transactionId}</span>
              </div>
              <div className="receipt-row">
                <span className="label">Amount Transferred</span>
                <span className="val text-success">₹{formatAmount(receipt?.amount)}</span>
              </div>
              <div className="receipt-row">
                <span className="label">Receiver Account</span>
                <span className="val">
                  {receipt?.receiverAccountNumber} ({receipt?.receiverCustomerName})
                </span>
              </div>
              <div className="receipt-row">
                <span className="label">Date &amp; Time</span>
                <span className="val">{formatDateTime(receipt?.transactionDate)}</span>
              </div>
            </div>

            <div className="receipt-actions">
              <button type="button" className="btn btn-secondary" onClick={handleReset}>
                Make Another Transfer
              </button>
              <button type="button" className="btn btn-primary" onClick={() => navigate('/customer/dashboard')}>
                Return to Dashboard
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
