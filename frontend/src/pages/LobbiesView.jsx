import { ArrowLeft, Users } from 'lucide-react';

export default function LobbiesView({ hostedLobbies, joinedLobbies, onBack, onRejoin }) {
  return (
    <main className="page-container">
      <div style={{ marginBottom: '1rem' }}>
        <button type="button" className="back-btn" onClick={onBack}>
          <ArrowLeft size={15} /> BACK
        </button>
      </div>

      <h1 className="page-title" style={{ marginBottom: '2rem' }}>
        LOBBY
      </h1>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: '2rem',
        }}
      >
        {/* YOUR LOBBIES */}
        <div className="cm-card" style={{ padding: '1.75rem' }}>
          <h2
            style={{
              fontSize: '1.15rem',
              fontWeight: 800,
              letterSpacing: '0.05em',
              marginBottom: '1.25rem',
              color: '#0f172a',
            }}
          >
            YOUR LOBBIES ({hostedLobbies.length})
          </h2>

          {hostedLobbies.length === 0 ? (
            <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
              You haven&apos;t created a lobby yet. Click &ldquo;Start a Room Lobby&rdquo; on Home!
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {hostedLobbies.map((room) => (
                <div
                  key={room.code}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.9rem 1.1rem',
                    borderRadius: '12px',
                    background: '#fffaf5',
                    border: '1.5px solid #fed7aa',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '1.1rem', letterSpacing: '0.08em' }}>
                      {room.code}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                      <Users size={13} style={{ verticalAlign: 'middle' }} />{' '}
                      {room.members?.length || 1} member(s)
                    </div>
                  </div>
                  <button
                    type="button"
                    className="cm-btn-orange"
                    style={{ height: '38px', padding: '0 1.1rem' }}
                    onClick={() => onRejoin(room.code)}
                  >
                    REJOIN
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* JOINED LOBBIES */}
        <div className="cm-card" style={{ padding: '1.75rem' }}>
          <h2
            style={{
              fontSize: '1.15rem',
              fontWeight: 800,
              letterSpacing: '0.05em',
              marginBottom: '1.25rem',
              color: '#0f172a',
            }}
          >
            JOINED LOBBIES ({joinedLobbies.length})
          </h2>

          {joinedLobbies.length === 0 ? (
            <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
              No joined lobbies yet. Enter an invite code on the Home page to join friends!
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {joinedLobbies.map((room) => (
                <div
                  key={room.code}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.9rem 1.1rem',
                    borderRadius: '12px',
                    background: '#f8fafc',
                    border: '1.5px solid #e2e8f0',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '1.1rem', letterSpacing: '0.08em' }}>
                      {room.code}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                      Host: <strong>{room.host}</strong> &bull; {room.members?.length || 1}{' '}
                      member(s)
                    </div>
                  </div>
                  <button
                    type="button"
                    className="cm-btn-dark"
                    style={{ height: '38px', padding: '0 1.1rem' }}
                    onClick={() => onRejoin(room.code)}
                  >
                    REJOIN
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}