import { LogOut } from 'lucide-react';
import LogoMark from '../LogoMark';

export default function BottomNav({ currentUser, onLogout, onNavigate }) {
  const go = (page) => {
    if (onNavigate) onNavigate(page);
  };

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-brand">
          <LogoMark size={34} />
          <div>
            <strong>CraveMatch</strong>
            <p>Group dining preference matcher. Decide where to eat, together.</p>
          </div>
        </div>

        <nav className="site-footer-links" aria-label="Footer">
          <button type="button" onClick={() => go('about')}>About</button>
          <button type="button" onClick={() => go('services')}>Services</button>
          <button type="button" onClick={() => go('terms')}>Terms &amp; Conditions</button>
        </nav>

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
      <div className="site-footer-copy">
        &copy; {new Date().getFullYear()} CraveMatch. All rights reserved.
      </div>
    </footer>
  );
}