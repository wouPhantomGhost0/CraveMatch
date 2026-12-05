import { Bell, Calendar } from 'lucide-react';

export default function HistoryView({
  historyItems,
  notifyFeedback,
  onToggleNotification,
  onCreateSession,
}) {
  return (
    <main className="page-container">
      <h1 className="page-title" style={{ marginBottom: '0.4rem' }}>
        RESTAURANT HISTORY
      </h1>
      <p style={{ textAlign: 'center', color: '#64748b', marginBottom: '2rem' }}>
        Winning group dining matches &amp; scheduled meetups
      </p>

      {notifyFeedback && (
        <div
          style={{
            background: '#ecfdf5',
            border: '1px solid #a7f3d0',
            color: '#059669',
            padding: '0.7rem 1rem',
            borderRadius: '10px',
            textAlign: 'center',
            fontWeight: 700,
            marginBottom: '1.25rem',
          }}
        >
          {notifyFeedback}
        </div>
      )}

      {historyItems.length === 0 ? (
        <div className="cm-card" style={{ padding: '2.5rem', textAlign: 'center' }}>
          <p style={{ color: '#64748b', marginBottom: '1rem' }}>
            No completed group matches yet. Start a lobby and finish rating 10 spots to log your
            group&apos;s top restaurant!
          </p>
          <button type="button" className="cm-btn-orange" onClick={onCreateSession}>
            Start a Room Lobby
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {historyItems.map((item, idx) => (
            <div
              key={`${item.lobbyCode}-${idx}`}
              className="cm-card"
              style={{
                padding: '1.25rem 1.5rem',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <img
                  src={item.image}
                  alt={item.restaurantName}
                  style={{
                    width: '68px',
                    height: '68px',
                    borderRadius: '12px',
                    objectFit: 'cover',
                    border: '1px solid #fed7aa',
                  }}
                />
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#0f172a' }}>
                    {item.restaurantName}
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#f97316', fontWeight: 700 }}>
                    Lobby: {item.lobbyCode} &bull; {item.matchScore}% Match
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#64748b', marginTop: '0.2rem' }}>
                    <Calendar size={13} style={{ verticalAlign: 'middle' }} /> Schedule:{' '}
                    {item.schedule || 'Flexible / Set in Lobby'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                className={item.reminderSet ? 'cm-btn-orange' : 'cm-btn-outline'}
                onClick={() => onToggleNotification(idx)}
              >
                <Bell size={16} />
                {item.reminderSet ? 'Notification Active' : 'Add Notification +'}
              </button>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}