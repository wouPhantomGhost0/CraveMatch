import { LogOut } from 'lucide-react';

export default function BottomNav({ currentUser, onLogout }) {
  if (!currentUser) return null;

  return (
    <footer className="bottom-nav" style={{ justifyContent: 'flex-end' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#64748b' }}>
          Signed in as <strong style={{ color: '#0f172a' }}>{currentUser.name}</strong>
        </span>
        <button
          type="button"
          onClick={onLogout}
          className="back-btn"
          style={{ borderColor: '#fecaca', color: '#dc2626', background: '#fef2f2' }}
        >
          <LogOut size={14} /> Log Out
        </button>
      </div>
    </footer>
  );
}