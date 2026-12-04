import { useState } from 'react';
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
  isStrictGmailFormat,
  matchesUser,
  normalizeSpot,
  parseBudgetNumber,
} from './roomLobby/roomUtils';




const QUICK_RESTRICTIONS = ['Pork', 'Shellfish', 'Gluten', 'Peanuts', 'Dairy', 'Eggs', 'Spicy'];

function RoomLobby({ roomCode, currentUser, onLeaveRoom, onSaveHistory }) {
  // Views inside an active room: 'lobby' | 'rate' | 'results' | 'analytics'
  const [subView, setSubView] = useState('lobby');
  const [analyticsTab, setAnalyticsTab] = useState('prematch');

  const [copied, setCopied] = useState(false);
  const [inviteInput, setInviteInput] = useState('');
  const [inviting, setInviting] = useState(false);
  const [editMembersMode, setEditMembersMode] = useState(false);

  // Synced room metadata (stored in MongoDB + cached locally)
  const [deadline, setDeadline] = useState(() => {
    return localStorage.getItem(`cm_deadline_${roomCode}`) || 'Today, 5:00 P.M. GMT+8';
  });
  const [locationPref, setLocationPref] = useState(() => {
    return localStorage.getItem(`cm_location_${roomCode}`) || 'Digos City';
  });

  // Member preferences
  const [budget, setBudget] = useState('');
  const [cannotEat, setCannotEat] = useState([]);
  const [foodInput, setFoodInput] = useState('');
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsSaved, setPrefsSaved] = useState(false);
  const [leaving, setLeaving] = useState(false);

  // Rate Spots (1/10 to 10/10) + Gemini Match state
  const [spotIndex, setSpotIndex] = useState(0);
  const [votes, setVotes] = useState({}); // { [spotId]: 'yes' | 'no' }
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
    try {
      const response = await fetch(`http://localhost:5000/api/rooms/${roomCode}/preferences`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: currentUser.name,
          email: currentUser.email,
          budget: budget.trim(),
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
    const budgets = members.map((m) => parseBudgetNumber(m.budget));
    const avgBudget =
      budgets.length > 0 ? budgets.reduce((a, b) => a + b, 0) / budgets.length : 350;
    const allRestrictions = members.flatMap((m) => m.cannotEat || []).map((r) => r.toLowerCase());

    const scored = diningSpots.map((spot) => {
      let score = 62;
      if (finalVotes[spot.id] === 'yes') score += 26;
      else score -= 12;
      if ((spot.avgPrice || 250) <= avgBudget) score += 8;
      else score -= 6;
      if (locationPref && spot.location.toLowerCase().includes(locationPref.trim().toLowerCase())) {
        score += 5;
      }
      const conflictCount = (spot.allergens || []).filter((a) =>
        allRestrictions.includes(a.toLowerCase())
      ).length;
      score -= conflictCount * 4;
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
      const normalizedMatches = (matchData.topMatches || []).map(normalizeSpot);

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

      const winner = normalizedMatches[0];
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
    const currentSpot = diningSpots[spotIndex];
    const updatedVotes = { ...votes, [currentSpot.id]: choice };
    setVotes(updatedVotes);

    // Record swipe vote in MongoDB
    submitSpotVote(roomCode, currentSpot.id, choice).catch(() => {});

    if (spotIndex + 1 < diningSpots.length) {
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

  // ==================== SUBVIEW 2: RATE SPOTS (1/10 to 10/10) ====================
  if (subView === 'rate') {
    const spot = diningSpots[spotIndex] || diningSpots[0];
    return (
      <RateSpotsView
        spot={spot}
        spotIndex={spotIndex}
        spotCount={diningSpots.length}
        onBack={() => setSubView('lobby')}
        onVote={handleVoteSpot}
      />
    );

    }

  // ==================== SUBVIEW 3: RESULTS PAGE (10/10) ====================
  if (subView === 'results') {
    return (
      <ResultsView
        rankedResults={rankedResults}
        spotCount={diningSpots.length}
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

  // ==================== SUBVIEW 4: GROUP ANALYTICS (PREMATCH & POSTMATCH) ====================
  if (subView === 'analytics') {
    return (
      <AnalyticsView
        roomCode={roomCode}
        room={room}
        locationPref={locationPref}
        diningSpots={diningSpots}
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

  // ==================== SUBVIEW 1: LOBBY ROOM (HOST & MEMBER) ====================
  return (
    <main className="page-container">

      {/* Top Bar: Back + Lobby Title + Copy/Leave */}
      <LobbyHeader
        roomCode={roomCode}
        copied={copied}
        onBack={onLeaveRoom}
        onCopy={handleCopyCode}
        onLeave={handlePermanentLeave}
        leaving={leaving}
      />

      {lobbyError && <div className="error-banner">{lobbyError}</div>}

      {/* Top Host / Member Controls Row */}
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

      {/* Main Two-Column Lobby Workspace */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))',
          gap: '1.5rem',
        }}
      >
        {/* LEFT: MEMBERS LIST & EDIT MEMBERS (HOST) */}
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
        />

        {/* RIGHT: YOUR PREFERRED BUDGET, ALLERGIES, LOCATION & SAVE & START MATCHING */}
        <MemberPreferencesForm
          budget={budget}
          onBudgetChange={(value) => {
            setBudget(value);
            setPrefsSaved(false);
          }}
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
        >
        </MemberPreferencesForm>
      </div>
    </main>
  );
}

export default RoomLobby;