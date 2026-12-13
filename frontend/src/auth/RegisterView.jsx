import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, RefreshCw, MailCheck } from 'lucide-react';
import { signupUser, sendGmailCode } from '../api';
import { isStrictGmail, generateStrongPassword } from '../shared/appData';
import TermsContent from '../shared/TermsContent';

export default function RegisterView({ onBack, onRegisterSuccess }) {
  const [sessionKey] = useState(() => Date.now());
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpNotice, setOtpNotice] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const handleSendVerificationCode = async () => {
    setError('');
    setOtpNotice('');
    if (!name.trim()) {
      setError('Please enter a unique username first.');
      return;
    }
    if (!isStrictGmail(email)) {
      setError('Please enter a real @gmail.com address (6–30 characters before @gmail.com).');
      return;
    }

    setSendingOtp(true);
    try {
      const res = await sendGmailCode(name.trim(), email.trim());
      setOtpSent(true);
      setOtpNotice(res.message);
    } catch (err) {
      setError(err.message || 'Could not verify Gmail address.');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !email.trim() || !password.trim()) {
      setError('Please fill in your unique username, Gmail address, and password.');
      return;
    }
    if (!isStrictGmail(email)) {
      setError('Only real @gmail.com addresses are allowed.');
      return;
    }
    if (!otpSent || !verificationCode.trim()) {
      setError('Please verify your real Gmail inbox first by clicking "SEND CODE".');
      return;
    }
    if (!agreed) {
      setError('Please read and accept the Terms and Conditions to create an account.');
      return;
    }
    setLoading(true);
    try {
      const userData = await signupUser(
        name.trim(),
        email.trim(),
        password,
        verificationCode.trim()
      );
      const registeredEmail = userData.email || email.trim();
      const registeredName = userData.name || name.trim();
      onRegisterSuccess({ name: registeredName, email: registeredEmail });
    } catch (err) {
      if (err.message?.includes('Failed to fetch')) {
        setError('Cannot reach the server. Make sure node server.js is running.');
      } else {
        setError(err.message || 'Could not create account.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="page-container">
      <div className="cm-card auth-page-card">
        <button type="button" className="back-btn" onClick={onBack}>
          <ArrowLeft size={15} /> BACK
        </button>

        <h1 className="page-title" style={{ marginTop: '0.75rem' }}>
          REGISTER
        </h1>

        <form key={`register-${sessionKey}`} onSubmit={handleSubmit} autoComplete="off">
          <div className="auth-two-col">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              <div>
                <label className="field-label">UNIQUE USERNAME:</label>
                <input
                  type="text"
                  name={`cm_reg_user_${sessionKey}`}
                  autoComplete="off"
                  className="cm-input"
                  placeholder="your unique username"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">REAL GMAIL ADDRESS</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    type="email"
                    name={`cm_reg_email_${sessionKey}`}
                    autoComplete="off"
                    className="cm-input"
                    placeholder="youremail@gmail.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setOtpSent(false);
                    }}
                  />
                  <button
                    type="button"
                    className="cm-btn-outline"
                    style={{ whiteSpace: 'nowrap', padding: '0 0.85rem', fontSize: '0.78rem' }}
                    onClick={handleSendVerificationCode}
                    disabled={sendingOtp}
                  >
                    <MailCheck size={15} />
                    {sendingOtp ? 'SENDING...' : otpSent ? 'RESEND' : 'SEND CODE'}
                  </button>
                </div>
              </div>

              {otpSent && (
                <div>
                  <label className="field-label">6-DIGIT GMAIL VERIFICATION CODE</label>
                  <input
                    type="text"
                    name={`cm_reg_otp_${sessionKey}`}
                    autoComplete="one-time-code"
                    maxLength={6}
                    className="cm-input"
                    placeholder="Enter 6-digit code from Gmail"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                  />
                </div>
              )}
            </div>

            <div>
              <label className="field-label">PASSWORD</label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name={`cm_reg_pass_${sessionKey}`}
                  autoComplete="new-password"
                  className="cm-input"
                  style={{ paddingRight: '2.6rem' }}
                  placeholder="your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: '0.75rem',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#64748b',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setPassword(generateStrongPassword());
                  setShowPassword(true);
                }}
                style={{
                  marginTop: '0.55rem',
                  background: '#fff7ed',
                  border: '1px solid #fed7aa',
                  color: '#f97316',
                  borderRadius: '8px',
                  padding: '0.4rem 0.75rem',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                }}
              >
                <RefreshCw size={13} /> Prefill Strong Password
              </button>
            </div>
          </div>

          {otpNotice && (
            <div
              style={{
                background: '#ecfdf5',
                border: '1px solid #a7f3d0',
                color: '#059669',
                padding: '0.7rem 1rem',
                borderRadius: '10px',
                textAlign: 'center',
                fontWeight: 600,
                fontSize: '0.86rem',
                marginBottom: '1rem',
              }}
            >
              {otpNotice}
            </div>
          )}
          <label
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.6rem',
              maxWidth: '340px',
              margin: '0 auto 1rem',
              fontSize: '0.86rem',
              color: '#334155',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              style={{ marginTop: '0.2rem', width: '16px', height: '16px', accentColor: '#f97316' }}
            />
            <span>
              I have read and agree to the{' '}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setShowTerms(true);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: '#f4511e',
                  fontWeight: 700,
                  textDecoration: 'underline',
                  cursor: 'pointer',
                  fontSize: 'inherit',
                }}
              >
                Terms and Conditions
              </button>
            </span>
          </label>
          {error && <div className="error-banner">{error}</div>}

          <div style={{ maxWidth: '340px', margin: '0 auto' }}>
            <button
              type="submit"
              className="cm-btn-orange"
              style={{ width: '100%' }}
                            disabled={loading || !agreed}
            >
              {loading ? 'CREATING ACCOUNT...' : 'CREATE ACCOUNT'}
            </button>
          </div>
        </form>
      </div>
            {showTerms && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Terms and Conditions"
          onClick={() => setShowTerms(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 1000,
            padding: '1rem',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#fff',
              borderRadius: '16px',
              maxWidth: '640px',
              width: '100%',
              maxHeight: '80vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            <div style={{ padding: '1.25rem 1.5rem', overflowY: 'auto' }}>
              <TermsContent />
            </div>
            <div
              style={{
                display: 'flex',
                gap: '0.75rem',
                justifyContent: 'flex-end',
                padding: '0.9rem 1.5rem',
                borderTop: '1px solid #f1f5f9',
              }}
            >
              <button type="button" className="cm-btn-outline" onClick={() => setShowTerms(false)}>
                CLOSE
              </button>
              <button
                type="button"
                className="cm-btn-orange"
                onClick={() => {
                  setAgreed(true);
                  setShowTerms(false);
                }}
              >
                I AGREE
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}