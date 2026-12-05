import { useMemo, useState } from 'react';
import AnalyticsView from './roomLobby/AnalyticsView';
import { updateRoomSettings, submitSpotVote, computeRoomMatch } from './api';
import LobbyHeader from './roomLobby/LobbyHeader';
import LobbyControls from './roomLobby/LobbyControls';
import MemberListPanel from './roomLobby/MemberListPanel';
import { useDiningSpots } from './roomLobby/useDiningSpots';
import { useRoomLobby } from './roomLobby/useRoomLobby';
import { FALLBACK_SPOTS } from './roomLobby/roomData';
import RateSpotsView from './roomLobby/RateSpotsView';
import ResultsView from './roomLobby/ResultsView';
import MemberPreferencesForm from './roomLobby/MemberPreferencesForm';
import {
  filterAndRankSpotsByFourFactors,
  isStrictGmailFormat,
  matchesUser,
  normalizeSpot,
  parseBudgetNumber,
} from './roomLobby/roomUtils';

const QUICK_WANTS = ['Chicken', 'Ramen', 'Pizza', 'Coffee', 'Milktea', 'Silog', 'Burgers'];
const QUICK_RESTRICTIONS = ['Pork', 'Shellfish', 'Gluten', 'Peanuts', 'Dairy', 'Eggs', 'Spicy'];

function RoomLobby({ roomCode, currentUser, onLeaveRoom, onSaveHistory }) {
  const [subView, setSubView] = useState('lobby');
  const [analyticsTab, setAnalyticsTab] = useState('prematch');

  const [copied, setCopied] = useState(false);
  const [inviteInput, setInviteInput] = useState('');
  const [inviting, setInviting] = useState(false);
  const [editMembersMode, setEditMembersMode] = useState(false);

  const [deadline, setDeadline] = useState(() => {
    return localStorage.getItem(`cm_deadline_${roomCode}`) || 'Today, 5:00 P.M. GMT+8';
  });
  const [locationPref, setLocationPref] = useState(() => {
    return localStorage.getItem(`cm_location_${roomCode}`) || 'Digos City';
  });

  // Member 4-factor preferences
  const [budget, setBudget] = useState('');
  const [wantsToTry, setWantsToTry] = useState(() => {
    try {
      const saved = localStorage.getItem(`cm_wants_${roomCode}_${currentUser?.name}`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [wantInput, setWantInput] = useState('');
  const [cannotEat, setCannotEat] = useState([]);
  const [foodInput, setFoodInput] = useState('');
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsSaved, setPrefsSaved] = useState(false);
  const [leaving, setLeaving] = useState(false);

  // Rate Spots + Match state
  const [spotIndex, setSpotIndex] = useState(0);
  const [votes, setVotes] = useState({});
  const [rankedResults, setRankedResults] = useState([]);
  const [aiSummary, setAiSummary] = useState('');
  const [matchingAi, setMatchingAi] = useState(false);

  const [diningSpots] = useDiningSpots(FALLBACK_SPOTS);
  const { room, setRoom, loading, lobbyError, setLobbyError } = useRoomLobby({
    roomCode,
    currentUser,
    setDeadline,
    setLocationPref,
    setBudget,
    setCannotEat,
    rankedResults,
    setRankedResults,
    aiSummary,
    setAiSummary,
  });

  // Dynamically filter & order the Rate Spots deck using all 4 deciding factors
  const activeSpots = useMemo(() => {
    return filterAndRankSpotsByFourFactors({
      spots: diningSpots,
      members: room?.members || [],
      locationPref,
      personalBudget: budget,
      personalWants: wantsToTry,
      personalAvoids: cannotEat,
    });
  }, [diningSpots, room?.members, locationPref, budget, wantsToTry, cannotEat]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setLobbyError('Could not copy room code.');
    }
  };

  const handleDeadlineChange = (val) => {
    setDeadline(val);
    localStorage.setItem(`cm_deadline_${roomCode}`, val);
    updateRoomSettings(roomCode, { deadline: val }).catch(() => {});
  };

  const handleLocationChange = (val) => {
    setLocationPref(val);
    localStorage.setItem(`cm_location_${roomCode}`, val);
    updateRoomSettings(roomCode, { location: val }).catch(() => {});
  };

  const handlePermanentLeave = async () => {
    setLeaving(true);
    setLobbyError('');
    try {
      const response = await fetch(`http://localhost:5000/api/rooms/${roomCode}/leave`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: currentUser.name,
          email: currentUser.email,
        }),
      });

      if (response.ok) {
        onLeaveRoom();
      } else {
        const data = await response.json();
        setLobbyError(data.message || 'Could not leave room.');
      }
    } catch {
      setLobbyError('Server error leaving room.');
    } finally {
      setLeaving(false);
    }
  };

  const handleRemoveMember = async (member) => {
    try {
      const response = await fetch(`http://localhost:5000/api/rooms/${roomCode}/leave`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: member.name,
          email: member.email,
        }),
      });
      if (response.ok) {
        const data = await response.json();
        if (!data.deleted) setRoom(data);
      }
    } catch {
      setLobbyError('Could not remove member.');
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    const cleanedEmail = inviteInput.trim().toLowerCase();
    if (!cleanedEmail) return;

    if (!isStrictGmailFormat(cleanedEmail)) {
      setLobbyError('Only registered @gmail.com accounts can be added to the lobby.');
      return;
    }

    setInviting(true);
    setLobbyError('');
    try {
      const response = await fetch(`http://localhost:5000/api/rooms/${roomCode}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanedEmail }),
      });
      const data = await response.json();

      if (response.ok) {
        setRoom(data);
        setInviteInput('');
      } else {
        setLobbyError(data.message || 'No registered account found with that Gmail.');
      }
    } catch {
      setLobbyError('Server error adding member.');
    } finally {
      setInviting(false);
    }
  };

  const addWant = (item) => {
    const cleaned = item.trim();
    if (!cleaned) return;
    const exists = wantsToTry.some((x) => x.toLowerCase() === cleaned.toLowerCase());
    if (!exists) {
      const updated = [...wantsToTry, cleaned];
      setWantsToTry(updated);
      localStorage.setItem(`cm_wants_${roomCode}_${currentUser?.name}`, JSON.stringify(updated));
      setPrefsSaved(false);
    }
    setWantInput('');
  };

  const removeWant = (itemToRemove) => {
    const updated = wantsToTry.filter((item) => item !== itemToRemove);
    setWantsToTry(updated);
    localStorage.setItem(`cm_wants_${roomCode}_${currentUser?.name}`, JSON.stringify(updated));
    setPrefsSaved(false);
  };

  const addRestriction = (item) => {
    const cleaned = item.trim();
    if (!cleaned) return;
    const exists = cannotEat.some((x) => x.toLowerCase() === cleaned.toLowerCase());
    if (!exists) {
      setCannotEat([...cannotEat, cleaned]);
      setPrefsSaved(false);
    }
    setFoodInput('');
  };

  const removeRestriction = (itemToRemove) => {
    setCannotEat(cannotEat.filter((item) => item !== itemToRemove));
    setPrefsSaved(false);
  };

  const savePreferencesToBackend = async () => {
    setSavingPrefs(true);
    setLobbyError('');
    localStorage.setItem(`cm_wants_${roomCode}_${currentUser?.name}`, JSON.stringify(wantsToTry));
    try {
      const response = await fetch(`http://localhost:5000/api/rooms/${roomCode}/preferences`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: currentUser.name,
          email: currentUser.email,
          budget: budget.trim(),
          wantsToTry,
          cannotEat,
          location: locationPref.trim(),
        }),
      });
      const data = await response.json();
      if (response.ok) {
        setRoom(data);
        setPrefsSaved(true);
        return true;
      } else {
        setLobbyError(data.message || 'Could not save preferences.');
        return false;
      }
    } catch {
      setLobbyError('Server error saving preferences.');
      return false;
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleSaveAndStartMatching = async (e) => {
    e.preventDefault();
    const ok = await savePreferencesToBackend();
    if (ok) {
      setSpotIndex(0);
      setVotes({});
      setSubView('rate');
    }
  };

  const computeFallbackResults = (finalVotes) => {
    const members = room?.members || [];
    const budgets = members
      .map((m) => parseBudgetNumber(m.budget))
      .filter((b) => b !== null);
    const avgBudget =
      budgets.length > 0 ? budgets.reduce((a, b) => a + b, 0) / budgets.length : 350;
    const allRestrictions = members.flatMap((m) => m.cannotEat || []).map((r) => r.toLowerCase());

    const scored = activeSpots.map((spot) => {
      let score = 65;
      if (finalVotes[spot.id] === 'yes') score += 24;
      else score -= 12;
      if ((spot.avgPrice || 250) <= avgBudget) score += 8;
      else score -= 6;
      if (locationPref && spot.withinLocation) {
        score += 7;
      }
      if (spot.matchedWants?.length > 0) {
        score += spot.matchedWants.length * 5;
      }
      const conflictCount = (spot.allergens || []).filter((a) =>
        allRestrictions.includes(a.toLowerCase())
      ).length;
      score -= conflictCount * 10;
      const clamped = Math.max(48, Math.min(98, Math.round(score)));
      return { ...spot, matchScore: clamped };
    });

    scored.sort((a, b) => b.matchScore - a.matchScore);
    return scored;
  };

  const runBackendAndGeminiMatch = async (finalVotes) => {
    setMatchingAi(true);
    try {
      const matchData = await computeRoomMatch(roomCode, finalVotes);
      const allowedIds = new Set(activeSpots.map((s) => String(s.id)));
      const normalizedMatches = (matchData.topMatches || [])
        .map(normalizeSpot)
        .filter((s) => allowedIds.has(String(s.id)));

      if (normalizedMatches.length > 0) {
        setRankedResults(normalizedMatches);
      } else {
        setRankedResults(computeFallbackResults(finalVotes));
      }

      if (matchData.aiSummary) {
        setAiSummary(matchData.aiSummary);
      }
      if (matchData.room) {
        setRoom(matchData.room);
      }

      const winner = normalizedMatches[0] || computeFallbackResults(finalVotes)[0];
      if (winner && onSaveHistory) {
        onSaveHistory({
          lobbyCode: roomCode,
          restaurantName: winner.shortName,
          matchScore: winner.matchScore,
          schedule: deadline,
          image: winner.image,
          reminderSet: false,
        });
      }
    } catch {
      const fallback = computeFallbackResults(finalVotes);
      setRankedResults(fallback);
      if (fallback[0] && onSaveHistory) {
        onSaveHistory({
          lobbyCode: roomCode,
          restaurantName: fallback[0].shortName,
          matchScore: fallback[0].matchScore,
          schedule: deadline,
          image: fallback[0].image,
          reminderSet: false,
        });
      }
    } finally {
      setMatchingAi(false);
    }
  };

  const handleVoteSpot = async (choice) => {
    const currentSpot = activeSpots[spotIndex];
    const updatedVotes = { ...votes, [currentSpot.id]: choice };
    setVotes(updatedVotes);

    submitSpotVote(roomCode, currentSpot.id, choice).catch(() => {});

    if (spotIndex + 1 < activeSpots.length) {
      setSpotIndex(spotIndex + 1);
    } else {
      setSubView('results');
      await runBackendAndGeminiMatch(updatedVotes);
    }
  };

  const isHost =
    room?.members?.some((m) => m.isHost && matchesUser(m, currentUser)) ||
    (room?.host &&
      currentUser?.name &&
      room.host.toLowerCase() === currentUser.name.toLowerCase());

  if (loading) {
    return (
      <main className="page-container" style={{ display: 'grid', placeItems: 'center' }}>
        <div className="cm-card" style={{ padding: '2.5rem', textAlign: 'center' }}>
          <p style={{ color: '#64748b', fontWeight: 600 }}>Loading {roomCode} lobby...</p>
        </div>
      </main>
    );
  }

  // ==================== SUBVIEW 2: RATE SPOTS ====================
  if (subView === 'rate') {
    const spot = activeSpots[spotIndex] || activeSpots[0];
    return (
      <RateSpotsView
        spot={spot}
        spotIndex={spotIndex}
        spotCount={activeSpots.length}
        onBack={() => setSubView('lobby')}
        onVote={handleVoteSpot}
      />
    );
  }

  // ==================== SUBVIEW 3: RESULTS PAGE ====================
  if (subView === 'results') {
    return (
      <ResultsView
        rankedResults={rankedResults}
        spotCount={activeSpots.length}
        matchingAi={matchingAi}
        aiSummary={aiSummary}
        onOpenAnalytics={() => {
          setAnalyticsTab('postmatch');
          setSubView('analytics');
        }}
        onReturnToLobby={() => setSubView('lobby')}
      />
    );
  }

  // ==================== SUBVIEW 4: GROUP ANALYTICS ====================
  if (subView === 'analytics') {
    return (
      <AnalyticsView
        roomCode={roomCode}
        room={room}
        locationPref={locationPref}
        diningSpots={activeSpots}
        rankedResults={rankedResults}
        votes={votes}
        aiSummary={aiSummary}
        analyticsTab={analyticsTab}
        onReturnToLobby={() => setSubView('lobby')}
        onChangeAnalyticsTab={setAnalyticsTab}
        onStartRating={() => setSubView('rate')}
      />
    );
  }

  // ==================== SUBVIEW 1: LOBBY ROOM ====================
  return (
    <main className="page-container">
      <LobbyHeader
        roomCode={roomCode}
        copied={copied}
        onBack={onLeaveRoom}
        onCopy={handleCopyCode}
        onLeave={handlePermanentLeave}
        leaving={leaving}
      />

      {lobbyError && <div className="error-banner">{lobbyError}</div>}

      <LobbyControls
        isHost={isHost}
        hostName={room?.host}
        onAddMember={handleAddMember}
        inviteInput={inviteInput}
        onInviteInputChange={setInviteInput}
        inviting={inviting}
        deadline={deadline}
        onDeadlineChange={handleDeadlineChange}
      />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))',
          gap: '1.5rem',
        }}
      >
        <MemberListPanel
          members={room?.members || []}
          currentUser={currentUser}
          isHost={isHost}
          editMembersMode={editMembersMode}
          onToggleEditMembers={() => setEditMembersMode(!editMembersMode)}
          onRemoveMember={handleRemoveMember}
          onOpenAnalytics={() => {
            setAnalyticsTab('prematch');
            setSubView('analytics');
          }}
          localWantsByUser={
            currentUser?.name ? { [currentUser.name.toLowerCase()]: wantsToTry } : {}
          }
        />

        <MemberPreferencesForm
          budget={budget}
          onBudgetChange={(value) => {
            setBudget(value);
            setPrefsSaved(false);
          }}
          wantInput={wantInput}
          onWantInputChange={setWantInput}
          onAddWant={addWant}
          quickWants={QUICK_WANTS}
          wantsToTry={wantsToTry}
          onRemoveWant={removeWant}
          foodInput={foodInput}
          onFoodInputChange={setFoodInput}
          onAddRestriction={addRestriction}
          quickRestrictions={QUICK_RESTRICTIONS}
          cannotEat={cannotEat}
          onRemoveRestriction={removeRestriction}
          locationPref={locationPref}
          onLocationChange={handleLocationChange}
          onSubmit={handleSaveAndStartMatching}
          savingPrefs={savingPrefs}
          onSavePreferences={savePreferencesToBackend}
          prefsSaved={prefsSaved}
        />
      </div>
    </main>
  );
}

export default RoomLobby;