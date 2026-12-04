import {Clock, UserPlus} from 'lucide-react';

export default function LobbyControls({
    isHost, hostName, onAddMember, inviteInput, onInviteInputChange, inviting, deadline, onDeadlineChange,
}) {
    return (
        <div
            style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '1.25rem',
            marginBottom: '1.5rem',
            }}
         >
            {/* Host: Add People (Registered Gmail Only) | Member: Group Invite Info */}
            {isHost ? (
            <form onSubmit={onAddMember} className="cm-card" style={{ padding: '1.25rem' }}>
                <label className="field-label">ADD PEOPLE (REGISTERED GMAIL ONLY)</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <input
                        type="email"
                        className="cm-input"
                        placeholder="Enter registered @gmail.com"
                        value={inviteInput}
                        onChange={(e) => onInviteInputChange(e.target.value)}
                    />
                    <button type="submit" className="cm-btn-dark" disabled={inviting}>
                        <UserPlus size={16} /> ADD
                    </button>
                </div>
          </form>
            ) : (
                <div className="cm-card" style={{ padding: '1.25rem' }}>
                    <label className="field-label">LOBBY STATUS</label>
                    <p style={{ fontSize: '0.9rem', color: '#475569' }}>
                        You joined <strong>{hostName}&apos;s</strong> dining room. Set your budget, allergies, and location below.
                    </p>
            </div>
            )}

            {/* Host: Set Deadline | Member: Deadline Display */}
            <div className="cm-card" style={{ padding: '1.25rem' }}>
                <label className="field-label">
                    <Clock size={14} style={{ verticalAlign: 'middle', color: '#f97316' }} />{' '}
                    {isHost ? 'SET DEADLINE' : 'DEADLINE (ADDED BY HOST)'}
                </label>
                {isHost ? (
                <input
                    type="text"
                    className="cm-input"
                    placeholder="mm/dd/yyyy, 5:00 P.M. GMT"
                    value={deadline}
                    onChange={(e) => onDeadlineChange(e.target.value)}
                />
                ) : (
                    <div
                        style={{
                            height: '44px',
                            display: 'flex',
                            alignItems: 'center',
                            padding: '0 0.95rem',
                            borderRadius: '10px',
                            background: '#fffaf5',
                            border: '1.5px solid #fed7aa',
                            fontWeight: 700,
                            color: '#0f172a',
                        }}
                     >
                        {deadline}
                    </div>
                )}
            </div>
        </div>
    );
}