import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { bankAccountApi, transferApi } from '../../api/services';
import type { AccountResponse, TransactionResponse } from '../../types/api';
import { formatAmount, formatDateTime } from '../../utils/format';

type Step = 'FORM' | 'CONFIRM' | 'RECEIPT';

export const FundTransferPage: React.FC = () => {
  const navigate = useNavigate();

  const [myAccount, setMyAccount] = useState<AccountResponse | null>(null);
  const [step, setStep] = useState<Step>('FORM');
  const [receiverAccountNumber, setReceiverAccountNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [receipt, setReceipt] = useState<TransactionResponse | null>(null);

  const loadAccount = () => {
    bankAccountApi.getMyAccount().then((res) => {
      if (res.success && res.data) setMyAccount(res.data);
    }).catch(() => {});
  };

  useEffect(() => {
    loadAccount();
  }, []);

  const receiverError = !receiverAccountNumber.trim()
    ? 'Receiver account number is required.'
    : receiverAccountNumber.trim().length > 20
      ? 'Account number cannot exceed 20 characters.'
      : '';

  const parsedAmount = Number(amount);
  const amountError = !amount
    ? 'Amount is required.'
    : Number.isNaN(parsedAmount) || parsedAmount < 0.01
      ? 'Amount must be greater than zero (minimum ₹0.01).'
      : '';

  const descriptionError = description.length > 255
    ? 'Description cannot exceed 255 characters.'
    : '';

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setErrorMessage('');

    if (receiverError || amountError || descriptionError) return;
    setStep('CONFIRM');
  };

  const handleConfirmTransfer = async () => {
    setLoading(true);
    setErrorMessage('');

    try {
      const res = await transferApi.initiate({
        receiverAccountNumber: receiverAccountNumber.trim(),
        amount: parsedAmount,
        description: description.trim() || undefined
      });
      if (res.success && res.data) {
        setReceipt(res.data);
        setStep('RECEIPT');
        loadAccount();
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Transfer failed. Please verify the receiver account and your balance.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setReceiverAccountNumber('');
    setAmount('');
    setDescription('');
    setSubmitted(false);
    setErrorMessage('');
    setReceipt(null);
    setStep('FORM');
  };

  return (
    <div className="transfer-container">
      <div className="page-header">
        <div>
          <h2>Internal Fund Transfer</h2>
          <p className="subtitle">Transfer money securely to any Coinwise bank account instantly.</p>
        </div>
      </div>

      <div className="transfer-card card">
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

            <form onSubmit={handleReview} noValidate>
              <div className="form-group">
                <label htmlFor="receiverAccountNumber">Receiver Account Number</label>
                <input
                  id="receiverAccountNumber"
                  type="text"
                  className={`form-control${submitted && receiverError ? ' is-invalid' : ''}`}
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
                  className={`form-control${submitted && amountError ? ' is-invalid' : ''}`}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                />
                {submitted && amountError && <div className="error-message">{amountError}</div>}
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
                <button type="submit" className="btn btn-primary" disabled={myAccount?.balance === 0}>
                  Continue to Review →
                </button>
              </div>
            </form>
          </div>
        )}

        {step === 'CONFIRM' && (
          <div className="confirmation-step">
            <div className="step-title">
              <h3>Review Transfer Details</h3>
              <p className="subtitle">Please verify the receiver and amount before confirming the transfer.</p>
            </div>

            <div className="review-details-box">
              <div className="review-row">
                <span className="label">From Account</span>
                <span className="val">{myAccount?.accountNumber}</span>
              </div>
              <div className="review-row">
                <span className="label">To Account</span>
                <span className="val font-mono">{receiverAccountNumber}</span>
              </div>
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

            {errorMessage && (
              <div className="alert alert-danger" style={{ marginBottom: 20, fontSize: 13 }}>
                {errorMessage}
              </div>
            )}

            <div className="confirm-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setStep('FORM')} disabled={loading}>
                ← Edit Details
              </button>
              <button type="button" className="btn btn-primary" onClick={handleConfirmTransfer} disabled={loading}>
                {loading && <span className="spinner" />}
                <span>{loading ? 'Processing Transfer...' : 'Confirm & Send Money'}</span>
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
            <p className="subtitle">Your internal transfer has been processed and confirmed by the bank.</p>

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
