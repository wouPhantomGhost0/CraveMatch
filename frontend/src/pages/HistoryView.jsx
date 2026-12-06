import { useState } from 'react';
import { Bell, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react';

const PAGE_SIZE = 10;

function formatRecordDate(isoOrText) {
  if (!isoOrText) return 'Not recorded';
  const parsed = new Date(isoOrText);
  if (Number.isNaN(parsed.getTime())) return String(isoOrText);
  return parsed.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function HistoryView({
  historyItems,
  notifyFeedback,
  onToggleNotification,
  onCreateSession,
}) {
  const [pageIdx, setPageIdx] = useState(0);

  const totalPages = Math.max(1, Math.ceil(historyItems.length / PAGE_SIZE));
  const safePage = Math.min(pageIdx, totalPages - 1);
  const start = safePage * PAGE_SIZE;
  const visibleItems = historyItems.slice(start, start + PAGE_SIZE);

  return (
    <main className="page-container">
      {/* Top-right 10 / page indicator matching wireframe */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: '0.5rem',
          marginBottom: '0.35rem',
          fontWeight: 800,
          color: '#0f172a',
          fontSize: '0.95rem',
        }}
      >
        <span>
          {PAGE_SIZE} / {historyItems.length || 10}
        </span>
        {totalPages > 1 && (
          <div style={{ display: 'flex', gap: '0.25rem' }}>
            <button
              type="button"
              className="chip-btn"
              disabled={safePage === 0}
              onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
            >
              <ChevronLeft size={14} />
            </button>
            <button
              type="button"
              className="chip-btn"
              disabled={safePage >= totalPages - 1}
              onClick={() => setPageIdx((p) => Math.min(totalPages - 1, p + 1))}
            >
              <ChevronRight size={14} />
            </button>
          </div>
        )}
      </div>

      <h1 className="page-title" style={{ marginBottom: '0.4rem' }}>
        RESTAURANT HISTORY
      </h1>
      <p style={{ textAlign: 'center', color: '#64748b', marginBottom: '2rem' }}>
        Official records of winning restaurants once each lobby deadline ends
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
            No official match records yet. Once a lobby reaches its deadline, the winning restaurant
            is automatically recorded here for everyone in the lobby!
          </p>
          <button type="button" className="cm-btn-orange" onClick={onCreateSession}>
            Start a Room Lobby
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {visibleItems.map((item) => (
            <div
              key={item.lobbyCode}
              className="cm-card"
              style={{
                padding: '1.15rem 1.4rem',
                display: 'grid',
                gridTemplateColumns: 'minmax(240px, 1.45fr) minmax(240px, 1fr)',
                alignItems: 'center',
                gap: '1.25rem',
              }}
            >
              {/* Left Column: Restaurant Photo + Name + Official Badge */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <img
                  src={item.image}
                  alt={item.restaurantName}
                  style={{
                    width: '72px',
                    height: '72px',
                    borderRadius: '12px',
                    objectFit: 'cover',
                    border: '1.5px solid #fed7aa',
                    flexShrink: 0,
                  }}
                />
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      color: '#15803d',
                      background: '#dcfce7',
                      padding: '0.15rem 0.5rem',
                      borderRadius: '999px',
                      marginBottom: '0.25rem',
                    }}
                  >
                    <CheckCircle2 size={12} /> OFFICIAL RESULT &bull; {item.matchScore}% MATCH
                  </div>
                  <div
                    style={{
                      fontWeight: 800,
                      fontSize: '1.15rem',
                      color: '#0f172a',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                    title={item.restaurantName}
                  >
                    {item.restaurantName}
                  </div>
                  {item.location && (
                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{item.location}</div>
                  )}
                </div>
              </div>

              {/* Right Column: Wireframe Metadata (Lobby, Match created, Match ended) + In-App Notification */}
              <div
                style={{
                  borderLeft: '1.5px solid #e2e8f0',
                  paddingLeft: '1.15rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.25rem',
                  fontSize: '0.83rem',
                  color: '#334155',
                }}
              >
                <div style={{ fontWeight: 800, color: '#f97316' }}>Lobby: {item.lobbyCode}</div>
                <div>
                  <strong>Match created:</strong> {formatRecordDate(item.createdAt)}
                </div>
                <div>
                  <strong>Match ended:</strong> {formatRecordDate(item.endedAt || item.schedule)}
                </div>

                <div style={{ marginTop: '0.45rem' }}>
                  <button
                    type="button"
                    className={item.reminderSet ? 'cm-btn-orange' : 'cm-btn-outline'}
                    style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                    onClick={() => onToggleNotification(item.lobbyCode)}
                  >
                    <Bell size={14} />
                    {item.reminderSet ? 'In-App Reminder On' : 'Add Notification +'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}