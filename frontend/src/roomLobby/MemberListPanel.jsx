import { matchesUser } from './roomUtils';

export default function MemberListPanel({
  members,
  currentUser,
  isHost,
  editMembersMode,
  onToggleEditMembers,
  onRemoveMember,
  onAddMember,
  inviteInput,
  onInviteInputChange,
  inviting,
  isOfficial,
  votingStatus,
  readinessUpdating,
  onReadyChange,
  localWantsByUser = {},
}) {
  return (
    <div
      className="cm-card"
      style={{
        padding: '1.5rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '1.15rem',
        flex: 1,
      }}
    >
      {/* Top: Add Members (Host) */}
      {isHost && (
        <form onSubmit={onAddMember}>
          <label className="field-label">ADD MEMBERS</label>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              type="email"
              className="cm-input"
              placeholder="Enter registered @gmail.com"
              value={inviteInput}
              onChange={(e) => onInviteInputChange(e.target.value)}
              disabled={isOfficial}
            />
            <button type="submit" className="cm-btn-dark" disabled={inviting || isOfficial}>
              {inviting ? '...' : 'ADD'}
            </button>
          </div>
        </form>
      )}

      {/* Bottom: Members List */}
      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '0.75rem',
          }}
        >
          <label className="field-label" style={{ marginBottom: 0 }}>
            MEMBERS ({members.length || 0})
          </label>

          {isHost && members.length > 1 && votingStatus === 'setup' && (
            <button
              type="button"
              onClick={onToggleEditMembers}
              style={{
                padding: '0.28rem 0.65rem',
                borderRadius: '8px',
                border: '1.5px solid #fed7aa',
                background: editMembersMode ? '#f97316' : '#fffaf5',
                color: editMembersMode ? '#ffffff' : '#f97316',
                fontSize: '0.72rem',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              {editMembersMode ? 'DONE' : 'EDIT'}
            </button>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {members.map((member, index) => {
            const isMe = matchesUser(member, currentUser);
            const memberWants =
              member.wantsToTry?.length > 0
                ? member.wantsToTry
                : localWantsByUser[member.name?.toLowerCase()] || [];
            const voteStatusLabel =
              member.voteStatus === 'submitted'
                ? 'Vote submitted'
                : member.voteStatus === 'abstained'
                  ? 'No vote submitted by deadline'
                  : 'Still voting';

            return (
              <div
                key={`${member.name}-${index}`}
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: '12px',
                  border: isMe ? '1.5px solid #fdba74' : '1.5px solid #e2e8f0',
                  background: isMe ? '#fff7ed' : '#f8fafc',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.5rem',
                  }}
                >
                  <div style={{ fontWeight: 800, fontSize: '0.92rem', color: '#0f172a' }}>
                    @{member.name}{' '}
                    {member.isHost && (
                      <span style={{ color: '#f97316', fontWeight: 700 }}>(host)</span>
                    )}
                    {isMe && !member.isHost && (
                      <span style={{ color: '#f97316', fontWeight: 700 }}>(you)</span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    {member.isHost && (
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          padding: '0.2rem 0.55rem',
                          borderRadius: '7px',
                          background: '#fef3c7',
                          color: '#b45309',
                        }}
                      >
                        Host
                      </span>
                    )}

                    {isHost && editMembersMode && votingStatus === 'setup' && !member.isHost && (
                      <button
                        type="button"
                        onClick={() => onRemoveMember(member)}
                        style={{
                          border: 'none',
                          background: '#fee2e2',
                          color: '#dc2626',
                          borderRadius: '7px',
                          padding: '0.25rem 0.55rem',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Remove
                      </button>
                    )}
                    {votingStatus === 'setup' && isMe ? (
                      <label
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          color: member.isReady ? '#15803d' : '#64748b',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(member.isReady)}
                          disabled={readinessUpdating}
                          onChange={(event) => onReadyChange(event.target.checked)}
                        />
                        Ready
                      </label>
                    ) : (
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          padding: '0.2rem 0.55rem',
                          borderRadius: '7px',
                          background:
                            votingStatus === 'setup'
                              ? member.isReady
                                ? '#dcfce7'
                                : '#f1f5f9'
                              : member.voteStatus === 'submitted'
                                ? '#dcfce7'
                                : member.voteStatus === 'abstained'
                                  ? '#fef3c7'
                                  : '#ffedd5',
                          color:
                            votingStatus === 'setup'
                              ? member.isReady
                                ? '#15803d'
                                : '#64748b'
                              : member.voteStatus === 'submitted'
                                ? '#15803d'
                                : member.voteStatus === 'abstained'
                                  ? '#a16207'
                                  : '#c2410c',
                        }}
                      >
                        {votingStatus === 'setup'
                          ? member.isReady
                            ? 'Ready'
                            : 'Not ready'
                          : voteStatusLabel}
                      </span>
                    )}
                  </div>
                </div>

                <div
                  style={{
                    marginTop: '0.5rem',
                    paddingTop: '0.5rem',
                    borderTop: '1px dashed #cbd5e1',
                    fontSize: '0.82rem',
                    color: '#475569',
                  }}
                >
                  <div>
                    <strong>Budget:</strong>{' '}
                    {member.budget ? (
                      <span style={{ color: '#059669', fontWeight: 700 }}>{member.budget} PHP</span>
                    ) : (
                      <span style={{ color: '#94a3b8' }}>0.00 PHP</span>
                    )}
                  </div>
                  <div style={{ marginTop: '0.25rem' }}>
                    <strong>Wants to Try:</strong>{' '}
                    {memberWants.length ? (
                      <span style={{ color: '#059669', fontWeight: 600 }}>
                        {memberWants.join(', ')}
                      </span>
                    ) : (
                      <span style={{ color: '#94a3b8' }}>Any</span>
                    )}
                  </div>
                  <div style={{ marginTop: '0.25rem' }}>
                    <strong>Avoids / Allergies:</strong>{' '}
                    {member.cannotEat?.length ? (
                      <span style={{ color: '#dc2626', fontWeight: 600 }}>
                        {member.cannotEat.join(', ')}
                      </span>
                    ) : (
                      <span style={{ color: '#94a3b8' }}>None</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}