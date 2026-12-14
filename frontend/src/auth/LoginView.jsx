import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { loginUser } from '../api';
import { isStrictGmail } from '../shared/appData';

const DEMO_USERNAME = 'User';
const DEMO_PASSWORD = '1234';
const DEMO_EMAIL = 'user@gmail.com';

const REMEMBER_KEY = 'cravematch_last_login';

function readRemembered() {
  try {
    return JSON.parse(localStorage.getItem(REMEMBER_KEY));
  } catch {
    return null;
  }
}

function saveRemembered(name, identifier) {
  try {
    localStorage.setItem(REMEMBER_KEY, JSON.stringify({ name, identifier }));
  } catch {
    // storage unavailable: ignore
  }
}

export default function LoginView({ onBack, onLoginSuccess }) {
  const [sessionKey] = useState(() => Date.now());
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [remembered, setRemembered] = useState(readRemembered);

  const forgetAccount = () => {
    try {
      localStorage.removeItem(REMEMBER_KEY);
    } catch {
      // ignore
    }
    setRemembered(null);
    setEmail('');
    setPassword('');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedIdentifier = (remembered ? remembered.identifier : email).trim();
    if (!trimmedIdentifier || !password.trim()) {
      setError('Please enter your email or demo username and password.');
      return;
    }

    // Instant bypass for the default demo account (User / 1234)
    if (
      trimmedIdentifier.toLowerCase() === DEMO_USERNAME.toLowerCase() &&
      password === DEMO_PASSWORD
    ) {
      setLoading(true);
      try {
        const userData = await loginUser(DEMO_EMAIL, DEMO_PASSWORD);
        saveRemembered(DEMO_USERNAME, DEMO_USERNAME);
        onLoginSuccess(userData);
      } catch (err) {
        setError(
          err.message?.includes('Failed to fetch')
            ? 'Cannot reach the server. Make sure node server.js is running.'
            : err.message || 'Could not sign in.'
        );
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!isStrictGmail(trimmedIdentifier)) {
      setError('Please enter a valid @gmail.com address (or use User / 1234).');
      return;
    }

    setLoading(true);
    try {
      const userData = await loginUser(trimmedIdentifier, password);
      const loggedInEmail = userData.email || trimmedIdentifier;
      const loggedInName = userData.name || loggedInEmail.split('@')[0];
      saveRemembered(loggedInName, loggedInEmail);
      onLoginSuccess({
        name: loggedInName,
        email: loggedInEmail,
        role: userData.role || 'user',
      });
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
          BACK
        </button>

        <h1 className="page-title" style={{ marginTop: '0.75rem' }}>
          LOGIN
        </h1>

        <form key={`login-${sessionKey}`} onSubmit={handleSubmit} autoComplete="off">
          <div className="auth-two-col">
            {remembered ? (
              <div>
                <label className="field-label">WELCOME BACK</label>
                <div
                  className="cm-input"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}
                >
                  <span>
                    <strong>{remembered.name}</strong>
                    <span style={{ color: '#64748b', marginLeft: '0.5rem', fontSize: '0.85rem' }}>
                      {remembered.identifier}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={forgetAccount}
                    style={{ background: 'none', border: 'none', color: '#f4511e', fontWeight: 700, cursor: 'pointer' }}
                  >
                    Not you?
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <label className="field-label">EMAIL ADDRESS OR USERNAME</label>
                <input
                  type="text"
                  name={`cm_login_email_${sessionKey}`}
                  autoComplete="off"
                  className="cm-input"
                  placeholder="youremail@gmail.com or User"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            )}
            <div>
              <label className="field-label">PASSWORD</label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name={`cm_login_pass_${sessionKey}`}
                  autoComplete="new-password"
                  autoFocus={Boolean(remembered)}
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