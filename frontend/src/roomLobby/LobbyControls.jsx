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
  hasStandings,
  onDeadlineChange,
  onViewStandings,
}) {
  const [countdown, setCountdown] = useState(() => formatCountdown(deadlineAt));

  useEffect(() => {
    setCountdown(formatCountdown(deadlineAt));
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
          {isHost ? 'SET DEADLINE (ONLY HOST CAN SET DEADLINE)' : 'MATCH DEADLINE'}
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
          {isOfficial ? 'OFFICIAL RESULT' : countdown || 'ACTIVE'}
        </span>
      </div>

      {isHost ? (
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

      <div style={{ marginTop: '0.75rem' }}>
        <button
          type="button"
          className={isOfficial ? 'cm-btn-orange' : 'cm-btn-outline'}
          style={{ width: '100%', justifyContent: 'center', fontSize: '0.82rem' }}
          onClick={onViewStandings}
        >
          {isOfficial
            ? 'VIEW OFFICIAL WINNER'
            : hasStandings
              ? 'VIEW CURRENT STANDINGS'
              : 'PREVIEW LIVE STANDINGS'}
        </button>
      </div>
    </div>
  );
}