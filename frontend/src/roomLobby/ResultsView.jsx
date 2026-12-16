import { ArrowLeft, BarChart3, RotateCcw, Sparkles } from 'lucide-react';

export default function ResultsView({
  rankedResults,
  spotCount,
  matchingAi,
  aiSummary,
  resultsAvailable,
  votingStatus,
  submittedMembers,
  totalMembers,
  deadline,
  currentMemberVoteStatus,
  currentMemberVoteProgress = 0,
  startingNewRound = false,
  onContinueVoting,
  onStartNewRound,
  onOpenAnalytics,
  onReturnToLobby,
}) {
  const topMatches = rankedResults.slice(0, 5);

  if (!resultsAvailable) {
    const votingInProgress = votingStatus === 'voting';
    const calculatingResults = votingStatus === 'completed';
    const canContinueVoting =
      votingInProgress && currentMemberVoteStatus === 'pending' && onContinueVoting;

    return (
      <main className="page-container">
        <h1 className="page-title" style={{ marginBottom: '1.75rem' }}>
          {votingInProgress
            ? 'VOTING IN PROGRESS'
            : calculatingResults
              ? 'PREPARING RESULTS'
              : 'WAITING FOR VOTING'}
        </h1>

        <section
          className="cm-card"
          aria-live="polite"
          style={{
            maxWidth: '680px',
            margin: '0 auto 1.5rem',
            padding: '2rem',
            textAlign: 'center',
          }}
        >
          <h2 style={{ color: '#0f172a', marginTop: 0 }}>
            {votingInProgress
              ? 'Results will be available when voting closes'
              : calculatingResults
                ? 'Everyone has finished voting'
                : 'Voting has not started yet'}
          </h2>
          <p style={{ color: '#475569', lineHeight: 1.6 }}>
            {votingInProgress
              ? 'Everyone can leave this screen and return later. Results and post-match analytics will appear after everyone submits their votes or the deadline passes.'
              : calculatingResults
                ? 'We are preparing the group ranking and analytics. Please check back in a moment.'
                : 'The host will open voting after reviewing the group’s readiness.'}
          </p>
          {votingInProgress && (
            <p style={{ color: '#f97316', fontWeight: 800 }}>
              {submittedMembers} of {totalMembers} members finished voting
            </p>
          )}
          {currentMemberVoteStatus === 'submitted' && (
            <p style={{ color: '#15803d', fontWeight: 700 }}>
              Your votes are submitted. You can return to the lobby while you wait.
            </p>
          )}
          {currentMemberVoteStatus === 'abstained' && (
            <p style={{ color: '#a16207', fontWeight: 700 }}>
              No vote was submitted before the deadline.
            </p>
          )}
          {deadline && votingInProgress && (
            <p style={{ color: '#64748b', fontSize: '0.86rem' }}>
              Voting deadline: {deadline}
            </p>
          )}
        </section>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          {canContinueVoting && (
            <button type="button" className="cm-btn-orange" onClick={onContinueVoting}>
              {currentMemberVoteProgress >= spotCount ? 'SUBMIT COMPLETED VOTE' : 'CONTINUE VOTING'}
            </button>
          )}
          <button type="button" className="cm-btn-outline" onClick={onOpenAnalytics}>
            <BarChart3 size={18} /> GROUP ANALYTICS
          </button>
          <button type="button" className="cm-btn-outline" onClick={onReturnToLobby}>
            <ArrowLeft size={17} /> RETURN TO LOBBY
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="page-container">
      <div style={{ textAlign: 'right', marginBottom: '0.5rem' }}>
        <span
          style={{
            fontWeight: 800,
            fontSize: '0.95rem',
            color: '#f97316',
            background: '#ffffff',
            padding: '0.35rem 0.85rem',
            borderRadius: '10px',
            border: '1.5px solid #fed7aa',
          }}
        >
          {spotCount} / {spotCount}
        </span>
      </div>

      <h1 className="page-title" style={{ marginBottom: '1.75rem' }}>RESULTS</h1>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
          maxWidth: '860px',
          margin: '0 auto 1.5rem',
        }}
      >
        {matchingAi && topMatches.length === 0 ? (
          <div className="cm-card" style={{ padding: '2rem', textAlign: 'center' }}>
            <p style={{ color: '#64748b', fontWeight: 700 }}>
              Calculating group rankings and generating AI recommendation...
            </p>
          </div>
        ) : (
          topMatches.map((spot, idx) => (
            <div
              key={spot.id}
              className="cm-card"
              style={{
                display: 'grid',
                gridTemplateColumns: '64px 72px 1fr 125px',
                alignItems: 'center',
                gap: '1rem',
                padding: '0.9rem 1.25rem',
                border: idx === 0 ? '2px solid #f97316' : '1.5px solid #fed7aa',
                background: idx === 0 ? '#fffaf5' : '#ffffff',
              }}
            >
              <div
                style={{
                  fontSize: '1.35rem',
                  fontWeight: 900,
                  color: idx === 0 ? '#f97316' : '#334155',
                  textAlign: 'center',
                }}
              >
                #{idx + 1}
              </div>

              <img
                src={spot.image}
                alt={spot.shortName}
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '12px',
                  objectFit: 'cover',
                  border: '1px solid #fed7aa',
                }}
              />

              <div>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
                  {spot.shortName}
                </div>
                <div style={{ fontSize: '0.84rem', color: '#64748b', marginTop: '0.15rem' }}>
                  {spot.location} &bull; {spot.priceRange}
                </div>
                {spot.rating != null && (
                  <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '0.3rem' }}>
                    Listed rating: {Number(spot.rating).toFixed(1)}/5
                  </div>
                )}
                {spot.mlPredictedRating != null && (
                  <div style={{ fontSize: '0.78rem', color: '#7c3aed', marginTop: '0.15rem' }}>
                    ML estimate (Metro Manila training data):{' '}
                    {Number(spot.mlPredictedRating).toFixed(1)}/5
                  </div>
                )}
              </div>

              <div
                style={{
                  textAlign: 'center',
                  padding: '0.55rem',
                  borderRadius: '12px',
                  background: idx === 0 ? '#f97316' : '#fff7ed',
                  color: idx === 0 ? '#ffffff' : '#f97316',
                  fontWeight: 800,
                }}
              >
                <div style={{ fontSize: '1.2rem', lineHeight: 1.1 }}>{spot.matchScore}%</div>
                <div style={{ fontSize: '0.72rem', letterSpacing: '0.06em' }}>MATCH</div>
              </div>
            </div>
          ))
        )}
      </div>

      {(matchingAi || aiSummary) && (
        <div
          className="cm-card"
          style={{
            maxWidth: '860px',
            margin: '0 auto 2rem',
            padding: '1.25rem 1.5rem',
            background: '#fffaf5',
            border: '1.5px solid #fed7aa',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              fontSize: '0.82rem',
              fontWeight: 800,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: '#f97316',
              marginBottom: '0.45rem',
            }}
          >
            <Sparkles size={15} /> AI GROUP RECOMMENDATION
          </div>
          <p style={{ fontSize: '0.92rem', color: '#334155', lineHeight: 1.6, margin: 0 }}>
            {matchingAi ? 'Analyzing group preferences and votes...' : aiSummary}
          </p>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        {onStartNewRound && (
          <button
            type="button"
            className="cm-btn-orange"
            disabled={startingNewRound}
            onClick={onStartNewRound}
          >
            <RotateCcw size={17} />
            {startingNewRound ? 'CREATING NEW ROOM...' : 'NEW ROUND WITH GROUP'}
          </button>
        )}
        <button
          type="button"
          className={onStartNewRound ? 'cm-btn-outline' : 'cm-btn-orange'}
          onClick={onOpenAnalytics}
        >
          <BarChart3 size={18} /> GROUP ANALYTICS
        </button>
        <button type="button" className="cm-btn-outline" onClick={onReturnToLobby}>
          <ArrowLeft size={17} /> RETURN TO LOBBY
        </button>
      </div>
    </main>
  );
}