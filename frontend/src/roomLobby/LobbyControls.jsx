import { useEffect, useState } from 'react';

function formatCountdown(targetIso) {
  if (!targetIso) return '';
  const diff = new Date(targetIso).getTime() - Date.now();
  if (Number.isNaN(diff)) return '';
  if (diff <= 0) return 'Deadline Reached';

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  if (days > 0) return `${days}d ${hours}h ${mins}m left`;
  if (hours > 0) return `${hours}h ${mins}m ${secs}s left`;
  return `${mins}m ${secs}s left`;
}

function toDatetimeLocalValue(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}`;
}

export default function LobbyControls({
  isHost,
  deadline,
  deadlineAt,
  isOfficial,
  resultsAvailable,
  votingStatus,
  deadlineReached,
  allMembersReady,
  readyMembers,
  totalMembers,
  onDeadlineChange,
  onStartVoting,
  onViewResults,
}) {
  const [countdown, setCountdown] = useState(() => formatCountdown(deadlineAt));

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(formatCountdown(deadlineAt));
    }, 1000);
    return () => clearInterval(timer);
  }, [deadlineAt]);

  const applyPresetMinutes = (minutes) => {
    const target = new Date(Date.now() + minutes * 60 * 1000);
    const label = target.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
    onDeadlineChange({ deadline: label, deadlineAt: target.toISOString() });
  };

  const applyTodayFivePm = () => {
    const target = new Date();
    target.setHours(17, 0, 0, 0);
    if (target.getTime() <= Date.now()) {
      target.setDate(target.getDate() + 1);
    }
    const label = target.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
    onDeadlineChange({ deadline: label, deadlineAt: target.toISOString() });
  };

  const handleDatePickerChange = (e) => {
    const val = e.target.value;
    if (!val) return;
    const parsed = new Date(val);
    if (Number.isNaN(parsed.getTime())) return;
    const label = parsed.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
    onDeadlineChange({ deadline: label, deadlineAt: parsed.toISOString() });
  };

  return (
    <div className="cm-card" style={{ padding: '1.35rem' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          marginBottom: '0.65rem',
        }}
      >
        <label className="field-label" style={{ marginBottom: 0 }}>
          {isHost ? 'SET VOTING DEADLINE' : 'VOTING DEADLINE'}
        </label>

        <span
          style={{
            fontSize: '0.72rem',
            fontWeight: 800,
            padding: '0.2rem 0.6rem',
            borderRadius: '999px',
            background: isOfficial ? '#dcfce7' : '#ffedd5',
            color: isOfficial ? '#15803d' : '#c2410c',
            whiteSpace: 'nowrap',
          }}
        >
          {isOfficial
            ? 'VOTING CLOSED'
            : deadlineReached
              ? 'DEADLINE PASSED'
              : countdown || 'ACTIVE'}
        </span>
      </div>

      {isHost && !isOfficial ? (
        <>
          <input
            type="datetime-local"
            className="cm-input"
            value={toDatetimeLocalValue(deadlineAt)}
            onChange={handleDatePickerChange}
          />
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.4rem',
              marginTop: '0.55rem',
            }}
          >
            <button
              type="button"
              className="chip-btn"
              style={{ fontSize: '0.74rem', padding: '0.25rem 0.55rem' }}
              onClick={() => applyPresetMinutes(1)}
            >
              +1m (Demo)
            </button>
            <button
              type="button"
              className="chip-btn"
              style={{ fontSize: '0.74rem', padding: '0.25rem 0.55rem' }}
              onClick={() => applyPresetMinutes(15)}
            >
              +15m
            </button>
            <button
              type="button"
              className="chip-btn"
              style={{ fontSize: '0.74rem', padding: '0.25rem 0.55rem' }}
              onClick={() => applyPresetMinutes(60)}
            >
              +1 hr
            </button>
            <button
              type="button"
              className="chip-btn"
              style={{ fontSize: '0.74rem', padding: '0.25rem 0.55rem' }}
              onClick={applyTodayFivePm}
            >
              5:00 PM
            </button>
          </div>
        </>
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
            fontSize: '0.9rem',
            color: '#0f172a',
          }}
        >
          {deadline}
        </div>
      )}

      {votingStatus === 'setup' && (
        <div style={{ marginTop: '0.85rem' }}>
          {isHost ? (
            <>
              <p style={{ color: '#475569', fontSize: '0.82rem', margin: '0 0 0.6rem' }}>
                {readyMembers} of {totalMembers} members are ready.
                {!allMembersReady && ' You can start anyway with an override.'}
              </p>
              <button
                type="button"
                className="cm-btn-orange"
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={onStartVoting}
                disabled={deadlineReached}
              >
                START VOTING
              </button>
            </>
          ) : (
            <p style={{ color: '#64748b', fontSize: '0.84rem', margin: 0 }}>
              Waiting for the host to start voting.
            </p>
          )}
        </div>
      )}

      {votingStatus === 'voting' && (
        <p style={{ color: '#c2410c', fontSize: '0.84rem', fontWeight: 700, margin: '0.85rem 0 0' }}>
          Voting in progress. Results will be available when voting closes.
        </p>
      )}

      {votingStatus === 'completed' && (
        <p style={{ color: '#15803d', fontSize: '0.84rem', fontWeight: 700, margin: '0.85rem 0 0' }}>
          {resultsAvailable ? 'Voting is closed. Results are available.' : 'Voting is closed. Preparing results.'}
        </p>
      )}

      <div style={{ marginTop: '0.75rem' }}>
        <button
          type="button"
          className={isOfficial ? 'cm-btn-orange' : 'cm-btn-outline'}
          style={{ width: '100%', justifyContent: 'center', fontSize: '0.82rem' }}
          onClick={onViewResults}
        >
          VIEW RESULTS
        </button>
      </div>
    </div>
  );
}