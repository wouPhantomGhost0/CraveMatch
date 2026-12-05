import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { loginUser } from '../api';
import { isStrictGmail } from '../shared/appData';

export default function LoginView({ onBack, onLoginSuccess }) {
  const [sessionKey] = useState(() => Date.now());
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password.trim()) {
      setError('Please enter your email address and password.');
      return;
    }
    if (!isStrictGmail(email)) {
      setError('Please enter a valid @gmail.com address.');
      return;
    }

    setLoading(true);
    try {
      const userData = await loginUser(email.trim(), password);
      const loggedInEmail = userData.email || email.trim();
      const loggedInName = userData.name || loggedInEmail.split('@')[0];
      onLoginSuccess({ name: loggedInName, email: loggedInEmail });
    } catch (err) {
      if (err.message?.includes('Failed to fetch')) {
        setError('Cannot reach the server. Make sure node server.js is running.');
      } else {
        setError(err.message || 'Invalid email or password.');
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
          LOGIN
        </h1>

        <form key={`login-${sessionKey}`} onSubmit={handleSubmit} autoComplete="off">
          <div className="auth-two-col">
            <div>
              <label className="field-label">EMAIL ADDRESS</label>
              <input
                type="email"
                name={`cm_login_email_${sessionKey}`}
                autoComplete="off"
                className="cm-input"
                placeholder="youremail@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label">PASSWORD</label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name={`cm_login_pass_${sessionKey}`}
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
            </div>
          </div>

          {error && <div className="error-banner">{error}</div>}

          <div style={{ maxWidth: '340px', margin: '0 auto' }}>
            <button
              type="submit"
              className="cm-btn-orange"
              style={{ width: '100%' }}
              disabled={loading}
            >
              {loading ? 'LOGGING IN...' : 'LOGIN'}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}