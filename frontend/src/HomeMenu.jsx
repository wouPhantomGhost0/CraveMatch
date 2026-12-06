import { useState } from 'react';
import {
  Plus,
  ArrowRight,
  Flame,
  Sparkles,
  FolderOpen,
  MapPin,
  Star,
  BookOpen,
  X,
  Compass,
} from 'lucide-react';
import { TRENDING_GUIDES } from './shared/appData';
import './HomeMenu.css';

export default function HomeMenu({
  user,
  featuredSpots = [],
  onCreateSession,
  onJoinSession,
  onOpenExplore,
  onOpenLobbies,
}) {
  const [roomCode, setRoomCode] = useState('');
  const [activeSpotModal, setActiveSpotModal] = useState(null);
  const [activeGuideModal, setActiveGuideModal] = useState(null);

  const handleJoin = (e) => {
    e.preventDefault();
    if (roomCode.trim()) {
      onJoinSession(roomCode.trim().toUpperCase());
    }
  };

  const featuredList = featuredSpots.filter((s) => s.tag === 'FEATURED').slice(0, 2);
  const trendingGuide = TRENDING_GUIDES[0];

  return (
    <main className="home-page">
      <div className="home-header-row">
        <h1 className="page-title">HOME</h1>
        <p>
          Welcome back, <strong>{user?.name || 'Foodie'}</strong> — create a new dining lobby or
          enter an invite code to match.
        </p>
      </div>

      {/* Primary Action Grid */}
      <section className="home-actions-grid">
        {/* Left: Start a Room Lobby */}
        <div className="home-action-box highlight">
          <div>
            <h2 className="home-action-title">START A ROOM LOBBY</h2>
            <p className="home-action-sub">
              Create a new session, invite friends, set your PHP budget &amp; allergies, and start
              matching spots.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="cm-btn-orange"
              style={{ flex: 1, minWidth: '185px', height: '46px' }}
              onClick={onCreateSession}
            >
              <Plus size={18} />
              create a new session
            </button>

            <button
              type="button"
              className="cm-btn-outline"
              style={{ height: '46px' }}
              onClick={onOpenLobbies}
            >
              <FolderOpen size={17} />
              My Lobbies
            </button>
          </div>
        </div>

        {/* Right: Join With a Code */}
        <div className="home-action-box">
          <div>
            <h2 className="home-action-title">JOIN WITH A CODE</h2>
            <p className="home-action-sub">
              Got a 6-character lobby code from your group host? Enter it below to jump in.
            </p>
          </div>

          <form onSubmit={handleJoin} className="home-join-row">
            <input
              type="text"
              className="home-code-input"
              placeholder="ex. 123ABC"
              maxLength={6}
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value)}
            />
            <button type="submit" className="cm-btn-dark" style={{ height: '46px' }}>
              JOIN <ArrowRight size={16} />
            </button>
          </form>
        </div>
      </section>

      {/* Featured & Trending Showcase */}
      <section className="showcase-grid">
        {/* Left: FEATURED */}
        <div>
          <div className="showcase-section-label">
            <Sparkles size={16} color="#f97316" />
            FEATURED SPOTS
          </div>
          <div className="featured-pair">
            {featuredList.map((spot) => (
              <div
                key={spot.id}
                className="spot-tile"
                onClick={() => setActiveSpotModal(spot)}
              >
                <img src={spot.image} alt={spot.name} />
                <div className="spot-tile-overlay">
                  <span className="spot-tile-badge">FEATURED</span>
                  <h3>{spot.name}</h3>
                  <p>
                    {spot.priceRange} · ★ {spot.rating || '4.6'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: TRENDING FOOD GUIDE */}
        <div>
          <div className="showcase-section-label">
            <Flame size={16} color="#f97316" />
            TRENDING GUIDE
          </div>
          {trendingGuide && (
            <div
              className="spot-tile"
              style={{ height: 'calc(100% - 28px)' }}
              onClick={() => setActiveGuideModal(trendingGuide)}
            >
              <img src={trendingGuide.image} alt={trendingGuide.title} />
              <div className="spot-tile-overlay">
                <span className="spot-tile-badge">{trendingGuide.badge}</span>
                <h3>{trendingGuide.title}</h3>
                <p>{trendingGuide.subtitle}</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Modal 1: Featured Spot Spotlight */}
      {activeSpotModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(17, 24, 39, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            zIndex: 1000,
          }}
          onClick={() => setActiveSpotModal(null)}
        >
          <div
            className="cm-card"
            style={{
              maxWidth: '520px',
              width: '100%',
              overflow: 'hidden',
              padding: 0,
              position: 'relative',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close spotlight"
              onClick={() => setActiveSpotModal(null)}
              style={{
                position: 'absolute',
                top: '0.85rem',
                right: '0.85rem',
                width: '34px',
                height: '34px',
                borderRadius: '999px',
                border: 'none',
                background: 'rgba(255,255,255,0.92)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={18} />
            </button>

            <img
              src={activeSpotModal.image}
              alt={activeSpotModal.name}
              style={{ width: '100%', height: '210px', objectFit: 'cover', display: 'block' }}
            />

            <div style={{ padding: '1.35rem' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                  marginBottom: '0.35rem',
                }}
              >
                <span className="spot-tile-badge">{activeSpotModal.cuisine || 'FEATURED'}</span>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    color: '#d97706',
                  }}
                >
                  <Star size={15} fill="#f59e0b" color="#f59e0b" />
                  {activeSpotModal.rating || '4.6'}
                </span>
              </div>

              <h2 style={{ fontSize: '1.25rem', marginBottom: '0.35rem' }}>
                {activeSpotModal.name}
              </h2>

              <p
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.88rem',
                  color: 'var(--text-muted)',
                  marginBottom: '0.85rem',
                }}
              >
                <MapPin size={14} color="#f97316" />
                {activeSpotModal.location} · <strong>{activeSpotModal.priceRange}</strong>
              </p>

              <p style={{ fontSize: '0.94rem', lineHeight: 1.55, marginBottom: '0.85rem' }}>
                {activeSpotModal.about}
              </p>

              {activeSpotModal.highlightTip && (
                <div
                  style={{
                    background: '#fff7ed',
                    border: '1px solid #fed7aa',
                    borderRadius: '10px',
                    padding: '0.65rem 0.85rem',
                    fontSize: '0.86rem',
                    color: '#9a3412',
                    marginBottom: '1.1rem',
                  }}
                >
                  {activeSpotModal.highlightTip}
                </div>
              )}

              <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="cm-btn-orange"
                  style={{ flex: 1, height: '42px' }}
                  onClick={() => {
                    const chosen = activeSpotModal;
                    setActiveSpotModal(null);
                    onOpenExplore && onOpenExplore(chosen);
                  }}
                >
                  <Compass size={16} />
                  View in Explore
                </button>
                <button
                  type="button"
                  className="cm-btn-dark"
                  style={{ flex: 1, height: '42px' }}
                  onClick={() => {
                    setActiveSpotModal(null);
                    onCreateSession && onCreateSession();
                  }}
                >
                  <Plus size={16} />
                  Start Group Lobby
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Trending Dining Guide Article */}
      {activeGuideModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(17, 24, 39, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            zIndex: 1000,
          }}
          onClick={() => setActiveGuideModal(null)}
        >
          <div
            className="cm-card"
            style={{
              maxWidth: '580px',
              width: '100%',
              maxHeight: '88vh',
              overflowY: 'auto',
              padding: 0,
              position: 'relative',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close article"
              onClick={() => setActiveGuideModal(null)}
              style={{
                position: 'absolute',
                top: '0.85rem',
                right: '0.85rem',
                width: '34px',
                height: '34px',
                borderRadius: '999px',
                border: 'none',
                background: 'rgba(255,255,255,0.92)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={18} />
            </button>

            <img
              src={activeGuideModal.image}
              alt={activeGuideModal.title}
              style={{ width: '100%', height: '200px', objectFit: 'cover', display: 'block' }}
            />

            <div style={{ padding: '1.45rem' }}>
              <span className="spot-tile-badge" style={{ marginBottom: '0.5rem' }}>
                <BookOpen size={12} style={{ marginRight: '0.3rem', verticalAlign: 'middle' }} />
                {activeGuideModal.badge}
              </span>

              <h2 style={{ fontSize: '1.28rem', marginTop: '0.4rem', marginBottom: '0.25rem' }}>
                {activeGuideModal.title}
              </h2>
              <p
                style={{
                  fontSize: '0.84rem',
                  color: 'var(--text-muted)',
                  marginBottom: '0.9rem',
                }}
              >
                {activeGuideModal.subtitle}
              </p>

              <p
                style={{
                  fontSize: '0.94rem',
                  lineHeight: 1.6,
                  marginBottom: '1rem',
                  paddingBottom: '0.9rem',
                  borderBottom: '1px solid var(--border-subtle)',
                }}
              >
                {activeGuideModal.summary}
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {activeGuideModal.sections.map((sec, idx) => (
                  <div key={idx}>
                    <h3 style={{ fontSize: '0.98rem', marginBottom: '0.25rem' }}>{sec.heading}</h3>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
                      {sec.body}
                    </p>
                  </div>
                ))}
              </div>

              <div
                style={{
                  display: 'flex',
                  gap: '0.65rem',
                  marginTop: '1.35rem',
                  flexWrap: 'wrap',
                }}
              >
                <button
                  type="button"
                  className="cm-btn-orange"
                  style={{ flex: 1, height: '42px' }}
                  onClick={() => {
                    setActiveGuideModal(null);
                    onOpenExplore && onOpenExplore(null);
                  }}
                >
                  <Compass size={16} />
                  Explore Recommended Spots
                </button>
                <button
                  type="button"
                  className="cm-btn-outline"
                  style={{ height: '42px' }}
                  onClick={() => setActiveGuideModal(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}