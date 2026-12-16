import { LogOut } from 'lucide-react';

export default function BottomNav({ currentUser, page, onLogout, onNavigate }) {
  const go = (targetPage) => {
    if (onNavigate) onNavigate(targetPage);
  };

  return (
    <footer className="top-nav site-footer">
      <nav className="nav-links" aria-label="Footer">
        <button
          type="button"
          className={`nav-link-btn ${page === 'about' ? 'active' : ''}`}
          onClick={() => go('about')}
        >
          ABOUT
        </button>
        <button
          type="button"
          className={`nav-link-btn ${page === 'services' ? 'active' : ''}`}
          onClick={() => go('services')}
        >
          SERVICES
        </button>
        <button
          type="button"
          className={`nav-link-btn ${page === 'terms' ? 'active' : ''}`}
          onClick={() => go('terms')}
        >
          TERMS &amp; CONDITIONS
        </button>
      </nav>

      <div className="site-footer-right">
        <span className="site-footer-copy">
          &copy; {new Date().getFullYear()} CraveMatch. All rights reserved.
        </span>

        {currentUser && (
          <div className="site-footer-user">
            <span>
              Signed in as <strong>{currentUser.name}</strong>
            </span>
            <button type="button" onClick={onLogout} className="site-footer-logout">
              <LogOut size={14} /> Log Out
            </button>
          </div>
        )}
      </div>
    </footer>
  );
}