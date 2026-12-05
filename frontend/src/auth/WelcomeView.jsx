import { ArrowRight } from 'lucide-react';

export default function WelcomeView({ onNavigate }) {
  return (
    <main className="page-container">
      <div className="welcome-grid">
        <div className="welcome-copy">
          <h1>
            Stop the Group Chat Debate: <span>Find Where Everyone Actually Wants to Eat</span>
          </h1>
          <p>
            CraveMatch decides where your group should eat using 4 key factors:{' '}
            <strong>location</strong>, <strong>personal budget</strong>,{' '}
            <strong>foods &amp; drinks you want to try</strong>, and{' '}
            <strong>foods &amp; drinks you want to avoid</strong>.
          </p>
          <div className="welcome-cta-row">
            <button
              type="button"
              className="cm-btn-orange"
              style={{ minWidth: '150px' }}
              onClick={() => onNavigate('login')}
            >
              Login <ArrowRight size={17} />
            </button>
            <button
              type="button"
              className="cm-btn-outline"
              style={{ minWidth: '150px' }}
              onClick={() => onNavigate('register')}
            >
              Register
            </button>
          </div>
        </div>

        <div className="welcome-collage">
          <div className="collage-card tall">
            <img
              className="collage-img"
              src="https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=700&q=80"
              alt="Friends dining together"
            />
          </div>
          <div className="collage-card">
            <img
              className="collage-img"
              src="https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=700&q=80"
              alt="Group pizza night"
            />
          </div>
          <div className="collage-card">
            <img
              className="collage-img"
              src="https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=700&q=80"
              alt="Shared group meal"
            />
          </div>
        </div>
      </div>
    </main>
  );
}