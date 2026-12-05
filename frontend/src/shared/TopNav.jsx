import { Utensils } from 'lucide-react';

export default function TopNav({ currentUser, page, onNavigate }) {
  return (
    <header className="top-nav">
      <button
        type="button"
        className="brand-logo-btn"
        onClick={() => onNavigate(currentUser ? 'home' : 'welcome')}
      >
        <span className="brand-badge">
          <Utensils size={20} />
        </span>
        <span className="brand-script">
          Crave<span>Match</span>
        </span>
      </button>

      {currentUser ? (
        <nav className="nav-links">
          <button
            type="button"
            className={`nav-link-btn ${page === 'explore' ? 'active' : ''}`}
            onClick={() => onNavigate('explore')}
          >
            EXPLORE
          </button>
          <button
            type="button"
            className={`nav-link-btn ${page === 'aiFinder' ? 'active' : ''}`}
            onClick={() => onNavigate('aiFinder')}
          >
            AI FINDER
          </button>
          <button
            type="button"
            className={`nav-link-btn ${page === 'home' ? 'active' : ''}`}
            onClick={() => onNavigate('home')}
          >
            HOME
          </button>
          <button
            type="button"
            className={`nav-link-btn ${page === 'lobbies' ? 'active' : ''}`}
            onClick={() => onNavigate('lobbies')}
          >
            LOBBY
          </button>
          <button
            type="button"
            className={`nav-link-btn ${page === 'history' ? 'active' : ''}`}
            onClick={() => onNavigate('history')}
          >
            RESTAURANT HISTORY
          </button>
        </nav>
      ) : (
        <nav className="nav-links">
          <button
            type="button"
            className={`nav-link-btn ${page === 'about' ? 'active' : ''}`}
            onClick={() => onNavigate('about')}
          >
            ABOUT US
          </button>
          <button
            type="button"
            className={`nav-link-btn ${page === 'services' ? 'active' : ''}`}
            onClick={() => onNavigate('services')}
          >
            SERVICES
          </button>
          <button
            type="button"
            className={`nav-link-btn ${page === 'settings' ? 'active' : ''}`}
            onClick={() => onNavigate('settings')}
          >
            SETTINGS
          </button>
        </nav>
      )}
    </header>
  );
}