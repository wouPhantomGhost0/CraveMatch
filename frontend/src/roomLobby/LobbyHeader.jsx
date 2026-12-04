import { ArrowLeft, Check, Copy, LogOut } from 'lucide-react';
export default function LobbyHeader({
    roomCode, copied, onBack, onCopy, onLeave, leaving
}) {
    return (
        <div
            style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '1rem',
                marginBottom: '1.5rem',
            }}
         >
            <button type="button" className="back-btn" onClick={onBack}>
                <ArrowLeft size={15} /> BACK
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <h1 className="page-title" style={{ margin: 0 }}>
                    {roomCode} LOBBY
                </h1>
                <button
                    type="button"
                    onClick={onCopy}
                    style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        height: '36px',
                        padding: '0 0.85rem',
                        borderRadius: '10px',
                        border: copied ? '1.5px solid #a7f3d0' : '1.5px solid #fed7aa',
                        background: copied ? '#ecfdf5' : '#ffffff',
                        color: copied ? '#059669' : '#f97316',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                    }}
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    {copied ? 'COPIED' : 'COPY CODE'}
                </button>
            </div>

            <button
                type="button"
                onClick={onLeave}
                disabled={leaving}
                className="back-btn"
                style={{ borderColor: '#fecaca', background: '#fef2f2', color: '#dc2626' }}
              >
                <LogOut size={14} /> {leaving ? 'LEAVING...' : 'LEAVE'}
            </button>
        </div>
    );
}