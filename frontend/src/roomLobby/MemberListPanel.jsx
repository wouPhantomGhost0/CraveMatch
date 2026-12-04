import {BarChart3, Crown, Edit3, Trash2, Users} from 'lucide-react';
import {matchesUser} from './roomUtils';

export default function MemberListPanel({
    members, currentUser, isHost, editMembersMode, onToggleEditMembers, onRemoveMember, onOpenAnalytics,
}) {
    return (
        <div
            className="cm-card"
            style={{
                padding: '1.5rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
            }}
         >
            <div>
                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '1rem',
                    }}
                 >
                    <h3 style={{ fontSize: '1rem', fontWeight: 800, letterSpacing: '0.05em' }}>
                        <Users size={18} style={{ verticalAlign: 'middle', color: '#f97316' }} /> MEMBERS (
                        {members.length || 0})
                    </h3>
        
                    {isHost && (
                        <button
                          type="button"
                          onClick={onToggleEditMembers}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                            padding: '0.35rem 0.75rem',
                            borderRadius: '8px',
                            border: '1.5px solid #fed7aa',
                            background: editMembersMode ? '#f97316' : '#fffaf5',
                            color: editMembersMode ? '#ffffff' : '#f97316',
                            fontSize: '0.76rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                         >
                          <Edit3 size={13} /> {editMembersMode ? 'DONE' : 'EDIT MEMBERS'}
                        </button>
                    )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {members.map((member, index) => {
                        const isMe = matchesUser(member, currentUser);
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
                              <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#0f172a' }}>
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
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '0.2rem',
                                      fontSize: '0.72rem',
                                      fontWeight: 800,
                                      padding: '0.2rem 0.55rem',
                                      borderRadius: '7px',
                                      background: '#fef3c7',
                                      color: '#b45309',
                                    }}
                                  >
                                    <Crown size={12} /> Host
                                  </span>
                                )}
        
                                {isHost && editMembersMode && !member.isHost && (
                                  <button
                                    type="button"
                                    onClick={() => onRemoveMember(member)}
                                    style={{
                                      border: 'none',
                                      background: '#fee2e2',
                                      color: '#dc2626',
                                      borderRadius: '7px',
                                      padding: '0.25rem 0.45rem',
                                      cursor: 'pointer',
                                    }}
                                    title="Remove member"
                                  >
                                    <Trash2 size={14} />
                                  </button>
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
                                  <span style={{ color: '#059669', fontWeight: 700 }}>
                                    {member.budget} PHP
                                  </span>
                                ) : (
                                  <span style={{ color: '#94a3b8' }}>0.00 PHP</span>
                                )}
                              </div>
                              <div style={{ marginTop: '0.25rem' }}>
                                <strong>Allergies:</strong>{' '}
                                {member.cannotEat?.length ? (
                                  member.cannotEat.join(', ')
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
        
                  <button
                    type="button"
                    className="cm-btn-outline"
                    style={{ width: '100%', marginTop: '1.25rem' }}
                    onClick={onOpenAnalytics}
                  >
                    <BarChart3 size={17} /> GROUP ANALYTICS
                  </button>
                </div>
    );
}