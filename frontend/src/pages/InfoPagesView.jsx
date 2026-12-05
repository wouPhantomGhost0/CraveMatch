import { ArrowLeft, Users, Sparkles, CheckCircle2, ShieldCheck } from 'lucide-react';

export default function InfoPagesView({ page, currentUser, onBack }) {
  return (
    <main className="page-container">
      <div className="cm-card" style={{ maxWidth: '820px', margin: '0 auto', padding: '2rem' }}>
        <button type="button" className="back-btn" onClick={onBack}>
          <ArrowLeft size={15} /> BACK
        </button>

        {page === 'about' && (
          <div style={{ marginTop: '1.25rem' }}>
            <h1 className="page-title" style={{ marginBottom: '1rem' }}>
              ABOUT US
            </h1>
            <p style={{ lineHeight: 1.7, color: '#334155', marginBottom: '1rem' }}>
              <strong>CraveMatch</strong> is a collaborative group dining preference matcher built
              to eliminate decision fatigue when eating out with friends, classmates, coworkers, or
              family.
            </p>
            <p style={{ lineHeight: 1.7, color: '#334155' }}>
              Every restaurant recommendation is decided by 4 core member factors:{' '}
              <strong>location</strong>, <strong>PHP budget limit</strong>,{' '}
              <strong>foods &amp; drinks members want to try</strong>, and{' '}
              <strong>foods &amp; drinks members want to avoid</strong>.
            </p>
          </div>
        )}

        {page === 'services' && (
          <div style={{ marginTop: '1.25rem' }}>
            <h1 className="page-title" style={{ marginBottom: '1.25rem' }}>
              SERVICES
            </h1>
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div style={{ padding: '1rem', borderRadius: '12px', background: '#fff7ed' }}>
                <strong>
                  <Users size={16} style={{ verticalAlign: 'middle', color: '#f97316' }} /> Private
                  Group Dining Lobbies
                </strong>
                <p style={{ fontSize: '0.9rem', color: '#475569', marginTop: '0.25rem' }}>
                  Create 6-character invite rooms and collect each member&apos;s location, budget,
                  desired foods/drinks, and limitations in real time.
                </p>
              </div>
              <div style={{ padding: '1rem', borderRadius: '12px', background: '#fff7ed' }}>
                <strong>
                  <Sparkles size={16} style={{ verticalAlign: 'middle', color: '#f97316' }} />{' '}
                  4-Factor Smart Match Engine
                </strong>
                <p style={{ fontSize: '0.9rem', color: '#475569', marginTop: '0.25rem' }}>
                  Automatically filters out avoided foods/drinks and over-budget spots while
                  prioritizing dishes and beverages the group wants to try.
                </p>
              </div>
              <div style={{ padding: '1rem', borderRadius: '12px', background: '#fff7ed' }}>
                <strong>
                  <CheckCircle2 size={16} style={{ verticalAlign: 'middle', color: '#f97316' }} />{' '}
                  Prematch &amp; Postmatch Group Analytics
                </strong>
                <p style={{ fontSize: '0.9rem', color: '#475569', marginTop: '0.25rem' }}>
                  Visualize group compatibility, food/drink overlap, and budget ranges before and
                  after voting.
                </p>
              </div>
            </div>
          </div>
        )}

        {page === 'settings' && (
          <div style={{ marginTop: '1.25rem' }}>
            <h1 className="page-title" style={{ marginBottom: '1.25rem' }}>
              SETTINGS
            </h1>
            <div style={{ display: 'grid', gap: '1rem', maxWidth: '480px', margin: '0 auto' }}>
              <div>
                <label className="field-label">DEFAULT CURRENCY</label>
                <input type="text" className="cm-input" value="PHP (₱) - Philippine Peso" readOnly />
              </div>
              <div>
                <label className="field-label">DEFAULT REGION</label>
                <input
                  type="text"
                  className="cm-input"
                  defaultValue="Digos City / Davao Region, Philippines"
                />
              </div>
              {currentUser && (
                <div
                  style={{
                    padding: '0.9rem',
                    borderRadius: '10px',
                    background: '#fffaf5',
                    border: '1px solid #fed7aa',
                    fontSize: '0.88rem',
                    color: '#334155',
                  }}
                >
                  <ShieldCheck size={16} style={{ verticalAlign: 'middle', color: '#f97316' }} />{' '}
                  Logged in as <strong>{currentUser.name}</strong> ({currentUser.email})
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}