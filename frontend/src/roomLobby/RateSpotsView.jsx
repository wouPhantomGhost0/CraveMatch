import { ArrowLeft, Heart, X } from 'lucide-react';

export default function RateSpotsView({
  spot,
  spotIndex,
  spotCount,
  isSubmitting = false,
  onBack,
  onVote,
}) {
  return (
    <main className="page-container">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1rem',
        }}
      >
        <button type="button" className="back-btn" onClick={onBack}>
          <ArrowLeft size={15} /> BACK TO LOBBY
        </button>
        <span
          style={{
            fontWeight: 800,
            fontSize: '1.05rem',
            color: '#f97316',
            background: '#ffffff',
            padding: '0.4rem 0.9rem',
            borderRadius: '10px',
            border: '1.5px solid #fed7aa',
          }}
        >
          {spotIndex + 1} / {spotCount}
        </span>
      </div>

      <h1 className="page-title" style={{ marginBottom: '1.75rem' }}>RATE SPOTS</h1>

      <div
        className="cm-card"
        style={{
          padding: '2rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '1.75rem',
          alignItems: 'center',
        }}
      >
        <div>
          <span
            style={{
              display: 'inline-block',
              fontSize: '0.75rem',
              fontWeight: 800,
              letterSpacing: '0.07em',
              textTransform: 'uppercase',
              color: '#f97316',
              marginBottom: '0.5rem',
            }}
          >
            {spot.cuisine}
          </span>
          <h2 style={{ fontSize: '1.65rem', lineHeight: 1.25, fontWeight: 800, color: '#0f172a' }}>
            {spot.name}
          </h2>
        </div>

        <div style={{ textAlign: 'center' }}>
          <div
            style={{
              borderRadius: '16px',
              overflow: 'hidden',
              border: '2px solid #fed7aa',
              height: '240px',
              marginBottom: '1.35rem',
            }}
          >
            <img
              src={spot.image}
              alt={spot.name}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '2.5rem' }}>
            <button
              type="button"
              onClick={() => onVote('yes')}
              disabled={isSubmitting}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.4rem',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                opacity: isSubmitting ? 0.6 : 1,
              }}
            >
              <span
                style={{
                  width: '62px',
                  height: '62px',
                  borderRadius: '50%',
                  background: '#f97316',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 8px 18px rgba(249, 115, 22, 0.32)',
                }}
              >
                <Heart size={28} fill="#ffffff" />
              </span>
              <span style={{ fontWeight: 800, fontSize: '0.9rem', color: '#0f172a' }}>YES</span>
            </button>

            <button
              type="button"
              onClick={() => onVote('no')}
              disabled={isSubmitting}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.4rem',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                opacity: isSubmitting ? 0.6 : 1,
              }}
            >
              <span
                style={{
                  width: '62px',
                  height: '62px',
                  borderRadius: '50%',
                  background: '#ffffff',
                  color: '#dc2626',
                  border: '2px solid #fecaca',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 6px 14px rgba(15, 23, 42, 0.06)',
                }}
              >
                <X size={28} />
              </span>
              <span style={{ fontWeight: 800, fontSize: '0.9rem', color: '#0f172a' }}>NO</span>
            </button>
          </div>
        </div>

        <div
          style={{
            background: '#fffaf5',
            border: '1.5px solid #fed7aa',
            borderRadius: '14px',
            padding: '1.25rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.65rem',
          }}
        >
          <h3
            style={{
              fontSize: '0.95rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: '#f97316',
            }}
          >
            Information
          </h3>
          <div style={{ fontSize: '0.9rem', color: '#334155' }}>
            <strong>Location:</strong> {spot.location}
          </div>
          <div style={{ fontSize: '0.9rem', color: '#334155' }}>
            <strong>Distance:</strong> {spot.distance}
          </div>
          <div style={{ fontSize: '0.9rem', color: '#334155' }}>
            <strong>Price Range:</strong>{' '}
            <span style={{ color: '#059669', fontWeight: 700 }}>{spot.priceRange}</span>
          </div>
          <div style={{ fontSize: '0.88rem', color: '#475569', lineHeight: 1.5 }}>
            <strong>About:</strong> {spot.about}
          </div>
        </div>
      </div>
    </main>
  );
}
