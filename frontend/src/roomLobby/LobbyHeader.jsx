export default function LobbyHeader({
  roomCode,
  copied,
  onBack,
  onCopy,
  onLeave,
  leaving,
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '1rem',
        marginBottom: '1.75rem',
      }}
    >
      <button type="button" className="back-btn" onClick={onBack}>
        BACK
      </button>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <h1 className="page-title" style={{ margin: 0 }}>
          {roomCode} LOBBY
        </h1>
        <button
          type="button"
          onClick={onCopy}
          style={{
            height: '34px',
            padding: '0 0.85rem',
            borderRadius: '10px',
            border: copied ? '1.5px solid #a7f3d0' : '1.5px solid #fed7aa',
            background: copied ? '#ecfdf5' : '#ffffff',
            color: copied ? '#059669' : '#f97316',
            fontWeight: 700,
            fontSize: '0.78rem',
            letterSpacing: '0.04em',
            cursor: 'pointer',
          }}
        >
          {copied ? 'COPIED' : 'COPY CODE'}
        </button>
      </div>

      <button
        type="button"
        onClick={onLeave}
        disabled={leaving}
        className="back-btn"
        style={{
          borderColor: '#fecaca',
          background: '#fef2f2',
          color: '#dc2626',
        }}
      >
        {leaving ? 'LEAVING...' : 'LEAVE'}
      </button>
    </div>
  );
}