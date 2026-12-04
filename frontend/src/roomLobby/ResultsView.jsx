import { ArrowLeft, BarChart3, Sparkles } from 'lucide-react';

export default function ResultsView({
  rankedResults,
  spotCount,
  matchingAi,
  aiSummary,
  onOpenAnalytics,
  onReturnToLobby,
}) {
  const topMatches = rankedResults.slice(0, 5);

  return (
    <main className="page-container">
      <div style={{ textAlign: 'right', marginBottom: '0.5rem' }}>
        <span
          style={{
            fontWeight: 800,
            fontSize: '0.95rem',
            color: '#f97316',
            background: '#ffffff',
            padding: '0.35rem 0.85rem',
            borderRadius: '10px',
            border: '1.5px solid #fed7aa',
          }}
        >
          {spotCount} / {spotCount}
        </span>
      </div>

      <h1 className="page-title" style={{ marginBottom: '1.75rem' }}>RESULTS</h1>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
          maxWidth: '860px',
          margin: '0 auto 1.5rem',
        }}
      >
        {matchingAi && topMatches.length === 0 ? (
          <div className="cm-card" style={{ padding: '2rem', textAlign: 'center' }}>
            <p style={{ color: '#64748b', fontWeight: 700 }}>
              Calculating group rankings and generating AI recommendation...
            </p>
          </div>
        ) : (
          topMatches.map((spot, idx) => (
            <div
              key={spot.id}
              className="cm-card"
              style={{
                display: 'grid',
                gridTemplateColumns: '64px 72px 1fr 125px',
                alignItems: 'center',
                gap: '1rem',
                padding: '0.9rem 1.25rem',
                border: idx === 0 ? '2px solid #f97316' : '1.5px solid #fed7aa',
                background: idx === 0 ? '#fffaf5' : '#ffffff',
              }}
            >
              <div
                style={{
                  fontSize: '1.35rem',
                  fontWeight: 900,
                  color: idx === 0 ? '#f97316' : '#334155',
                  textAlign: 'center',
                }}
              >
                #{idx + 1}
              </div>

              <img
                src={spot.image}
                alt={spot.shortName}
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '12px',
                  objectFit: 'cover',
                  border: '1px solid #fed7aa',
                }}
              />

              <div>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                  {spot.shortName}
                </div>
                <div style={{ fontSize: '0.84rem', color: '#64748b', marginTop: '0.15rem' }}>
                  {spot.location} &bull; {spot.priceRange}
                </div>
              </div>

              <div
                style={{
                  textAlign: 'center',
                  padding: '0.55rem',
                  borderRadius: '12px',
                  background: idx === 0 ? '#f97316' : '#fff7ed',
                  color: idx === 0 ? '#ffffff' : '#f97316',
                  fontWeight: 800,
                }}
              >
                <div style={{ fontSize: '1.2rem', lineHeight: 1.1 }}>{spot.matchScore}%</div>
                <div style={{ fontSize: '0.72rem', letterSpacing: '0.06em' }}>MATCH</div>
              </div>
            </div>
          ))
        )}
      </div>

      {(matchingAi || aiSummary) && (
        <div
          className="cm-card"
          style={{
            maxWidth: '860px',
            margin: '0 auto 2rem',
            padding: '1.25rem 1.5rem',
            background: '#fffaf5',
            border: '1.5px solid #fed7aa',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              fontSize: '0.82rem',
              fontWeight: 800,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: '#f97316',
              marginBottom: '0.45rem',
            }}
          >
            <Sparkles size={15} /> AI GROUP RECOMMENDATION
          </div>
          <p style={{ fontSize: '0.92rem', color: '#334155', lineHeight: 1.6, margin: 0 }}>
            {matchingAi ? 'Analyzing group preferences and votes...' : aiSummary}
          </p>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <button type="button" className="cm-btn-orange" onClick={onOpenAnalytics}>
          <BarChart3 size={18} /> GROUP ANALYTICS
        </button>
        <button type="button" className="cm-btn-outline" onClick={onReturnToLobby}>
          <ArrowLeft size={17} /> RETURN TO LOBBY
        </button>
      </div>
    </main>
  );
}
