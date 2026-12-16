import { useEffect, useMemo, useRef, useState } from 'react';
import AnalyticsView from './roomLobby/AnalyticsView';
import {
  completeRoomVote,
  computeRoomMatch,
  createRoom,
  joinRoom,
  leaveRoom,
  startRoomVoting,
  submitSpotVote,
  updateMemberPreferences,
  updateMemberReadiness,
  updateRoomSettings,
} from './api';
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
} from './roomLobby/roomUtils';

const QUICK_WANTS = ['Chicken', 'Ramen', 'Pizza', 'Coffee', 'Milktea', 'Silog', 'Burgers'];
const QUICK_RESTRICTIONS = ['Pork', 'Shellfish', 'Gluten', 'Peanuts', 'Dairy', 'Eggs', 'Spicy'];

function RoomLobby({
  roomCode,
  currentUser,
  onLeaveRoom,
  onSwitchRoom,
  onSaveHistory,
  onPushNotification,
}) {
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
  const [updatingReadiness, setUpdatingReadiness] = useState(false);
  const [prefsSaved, setPrefsSaved] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [startingNewRound, setStartingNewRound] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const finalizingMatchRef = useRef(false);

  // Rate Spots + Match state
  const [spotIndex, setSpotIndex] = useState(0);
  const [rankedResults, setRankedResults] = useState([]);
  const [aiSummary, setAiSummary] = useState('');
  const [voteSubmitting, setVoteSubmitting] = useState(false);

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

  useEffect(() => {
    const interval = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const votingStatus = room?.votingStatus || 'setup';
  const deadlineReached = Boolean(
    room?.deadlineAt && nowTick >= new Date(room.deadlineAt).getTime()
  );
  const resultsAvailable = Boolean(
    votingStatus === 'completed' && ['matched', 'official'].includes(room?.status)
  );
  const roomMembers = room?.members || [];
  const currentMember = roomMembers.find((member) => matchesUser(member, currentUser));
  const currentMemberVoteStatus = currentMember?.voteStatus || 'pending';
  const submittedMembers = roomMembers.filter((member) => member.voteStatus === 'submitted').length;
  const totalMembers = roomMembers.length;
  const readyMembers = roomMembers.filter((member) => member.isReady).length;
  const allMembersReady = totalMembers > 0 && readyMembers === totalMembers;

  // Calculate results only after every member submits or the voting deadline expires.
  useEffect(() => {
    if (!room || finalizingMatchRef.current) return;
    const shouldFinalize =
      (room.votingStatus === 'completed' && !['matched', 'official'].includes(room.status)) ||
      (room.votingStatus === 'voting' && deadlineReached);
    if (!shouldFinalize) return;

    finalizingMatchRef.current = true;
    (async () => {
      try {
        const matchData = await computeRoomMatch(roomCode);
        const finalMatches = (matchData.topMatches || []).map(normalizeSpot);
        if (finalMatches.length > 0) {
          setRankedResults(finalMatches);
        }
        if (matchData.aiSummary) setAiSummary(matchData.aiSummary);
        if (matchData.room) setRoom(matchData.room);

        const winner = finalMatches[0];
        if (winner && onSaveHistory) {
          onSaveHistory({
            lobbyCode: roomCode,
            restaurantName: winner.shortName || winner.name,
            location: winner.location || locationPref,
            matchScore: winner.matchScore || 90,
            schedule: deadline,
            createdAt: matchData.room?.createdAt || room.createdAt,
            endedAt: matchData.room?.endedAt || room.deadlineAt || new Date().toISOString(),
            image: winner.image,
            reminderSet: false,
          });
        }

        if (onPushNotification && matchData.room?.status === 'official') {
          onPushNotification({
            title: `Lobby ${roomCode} Deadline Ended!`,
            message: winner
              ? `Official Winner: ${winner.shortName || winner.name} (${winner.matchScore}% Match). Saved to Restaurant History!`
              : `Lobby ${roomCode} match session has officially ended.`,
          });
        }
      } catch (error) {
        setLobbyError(error.message || 'Could not finalize voting results.');
      } finally {
        finalizingMatchRef.current = false;
      }
    })();
  }, [
    room,
    roomCode,
    onSaveHistory,
    onPushNotification,
    locationPref,
    deadline,
    setRoom,
    setLobbyError,
    deadlineReached,
  ]);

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

  const votingDeck = (() => {
    if (votingStatus !== 'voting' || !Array.isArray(room?.votingSpotIds)) return activeSpots;
    const spotsById = new Map(diningSpots.map((spot) => [String(spot.id), spot]));
    return room.votingSpotIds.map((id) => spotsById.get(String(id))).filter(Boolean);
  })();

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setLobbyError('Could not copy room code.');
    }
  };

  const handleDeadlineChange = ({ deadline: nextLabel, deadlineAt: nextIso }) => {
    setDeadline(nextLabel);
    localStorage.setItem(`cm_deadline_${roomCode}`, nextLabel);
    updateRoomSettings(roomCode, { deadline: nextLabel, deadlineAt: nextIso })
      .then((updatedRoom) => {
        if (updatedRoom) setRoom(updatedRoom);
      })
      .catch((error) => setLobbyError(error.message || 'Could not update the voting deadline.'));
  };

  const handleLocationChange = (val) => {
    setLocationPref(val);
    localStorage.setItem(`cm_location_${roomCode}`, val);
    updateRoomSettings(roomCode, { location: val })
      .then((updatedRoom) => {
        if (updatedRoom) setRoom(updatedRoom);
      })
      .catch((error) => setLobbyError(error.message || 'Could not update the lobby location.'));
  };

  const handlePermanentLeave = async () => {
    setLeaving(true);
    setLobbyError('');
    try {
      await leaveRoom(roomCode, currentUser);
      onLeaveRoom();
    } catch (error) {
      setLobbyError(error.message || 'Could not leave room.');
    } finally {
      setLeaving(false);
    }
  };

  const handleRemoveMember = async (member) => {
    try {
      const data = await leaveRoom(roomCode, member);
      if (!data.deleted) setRoom(data);
    } catch (error) {
      setLobbyError(error.message || 'Could not remove member.');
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
      const data = await joinRoom(roomCode, { email: cleanedEmail });
      setRoom(data);
      setInviteInput('');
    } catch (error) {
      setLobbyError(error.message || 'No registered account found with that Gmail.');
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
      const data = await updateMemberPreferences(roomCode, {
        name: currentUser.name,
        email: currentUser.email,
        budget: budget.trim(),
        wantsToTry,
        cannotEat,
        location: locationPref.trim(),
      });
      setRoom(data);
      setPrefsSaved(true);
      return data;
    } catch (error) {
      setLobbyError(error.message || 'Could not save preferences.');
      return null;
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleSavePreferences = async (e) => {
    e.preventDefault();
    if (votingStatus !== 'setup') return;
    await savePreferencesToBackend();
  };

  const handleOpenResults = () => {
    setSubView('results');
  };

  const handleStartNewRound = async () => {
    if (!room || startingNewRound) return;
    setStartingNewRound(true);
    setLobbyError('');
    try {
      const newRoom = await createRoom({
        host: currentUser?.name || room.host,
        email: currentUser?.email || '',
        location: locationPref || room.location || 'Digos City',
        members: (room.members || []).map((m) => ({
          name: m.name,
          email: m.email,
          budget: m.budget || '',
          wantsToTry: Array.isArray(m.wantsToTry) ? m.wantsToTry : [],
          cannotEat: Array.isArray(m.cannotEat) ? m.cannotEat : [],
        })),
      });

      if (onPushNotification) {
        onPushNotification({
          title: `New Round Started (${newRoom.code})`,
          message: `Carried over ${newRoom.members?.length || 1} group member(s) & preferences from ${roomCode}.`,
        });
      }

      if (onSwitchRoom) {
        setSubView('lobby');
        setRankedResults([]);
        setAiSummary('');
        setSpotIndex(0);
        onSwitchRoom(newRoom.code);
      }
    } catch (error) {
      setLobbyError(error.message || 'Could not start a new round with this group.');
    } finally {
      setStartingNewRound(false);
    }
  };

  const handleFinishVoting = async () => {
    try {
      const completedRoom = await completeRoomVote(roomCode, currentUser);
      setRoom(completedRoom);
      setSubView('results');
      return true;
    } catch (error) {
      setLobbyError(error.message || 'Could not submit your votes.');
      return false;
    }
  };

  const handleVoteSpot = async (choice) => {
    if (votingStatus !== 'voting' || currentMemberVoteStatus !== 'pending') return;
    const currentSpot = votingDeck[spotIndex];
    if (!currentSpot) {
      setLobbyError('The voting restaurant list is unavailable. Return to the lobby and try again.');
      return;
    }

    setVoteSubmitting(true);
    try {
      const updatedRoom = await submitSpotVote(roomCode, currentSpot.id, choice, currentUser);
      setRoom(updatedRoom);

      const updatedMember = updatedRoom.members.find((member) => matchesUser(member, currentUser));
      const progress = updatedMember?.voteProgress || 0;
      if (progress < votingDeck.length) {
        setSpotIndex(progress);
        return;
      }

      const submitted = await handleFinishVoting();
      if (!submitted) setSubView('lobby');
    } catch (error) {
      setLobbyError(error.message || 'Could not submit your vote.');
    } finally {
      setVoteSubmitting(false);
    }
  };

  const handleToggleReady = async (ready) => {
    if (votingStatus !== 'setup' || !currentMember) return;
    setLobbyError('');
    setUpdatingReadiness(true);
    try {
      let updatedRoom = room;
      if (ready) {
        updatedRoom = await savePreferencesToBackend();
        if (!updatedRoom) return;
      }
      const readyRoom = await updateMemberReadiness(roomCode, currentUser, ready);
      setRoom(readyRoom);
    } catch (error) {
      setLobbyError(error.message || 'Could not update readiness.');
    } finally {
      setUpdatingReadiness(false);
    }
  };

  const handleStartVoting = async () => {
    if (!isHost || votingStatus !== 'setup' || !activeSpots.length) return;
    setLobbyError('');
    const savedRoom = await savePreferencesToBackend();
    if (!savedRoom) return;

    const unready = savedRoom.members.filter((member) => !member.isReady);
    const override = unready.length > 0;
    if (
      override &&
      !window.confirm(
        `${unready.map((member) => member.name).join(', ')} ${
          unready.length === 1 ? 'is' : 'are'
        } not ready. Start voting anyway?`
      )
    ) {
      return;
    }

    const startSpots = filterAndRankSpotsByFourFactors({
      spots: diningSpots,
      members: savedRoom.members,
      locationPref,
      personalBudget: budget,
      personalWants: wantsToTry,
      personalAvoids: cannotEat,
    });

    try {
      const startedRoom = await startRoomVoting(
        roomCode,
        currentUser,
        startSpots.map((spot) => String(spot.id)),
        override
      );
      setRoom(startedRoom);
      setSpotIndex(0);
      setSubView('rate');
    } catch (error) {
      setLobbyError(error.message || 'Could not start voting.');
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
    if (votingStatus !== 'voting' || currentMemberVoteStatus !== 'pending') {
      return (
        <ResultsView
          rankedResults={rankedResults}
          spotCount={votingDeck.length}
          matchingAi={false}
          aiSummary={aiSummary}
          resultsAvailable={resultsAvailable}
          votingStatus={votingStatus}
          submittedMembers={submittedMembers}
          totalMembers={totalMembers}
          deadline={deadline}
          currentMemberVoteStatus={currentMemberVoteStatus}
          startingNewRound={startingNewRound}
          onContinueVoting={() => setSubView('rate')}
          onStartNewRound={handleStartNewRound}
          onOpenAnalytics={() => {
            setAnalyticsTab('prematch');
            setSubView('analytics');
          }}
          onReturnToLobby={() => setSubView('lobby')}
        />
      );
    }

    const spot = votingDeck[spotIndex];
    if (!spot) {
      return (
        <main className="page-container">
          <div className="error-banner">
            The voting restaurant list is unavailable. Return to the lobby and contact the host.
          </div>
          <button type="button" className="cm-btn-outline" onClick={() => setSubView('lobby')}>
            RETURN TO LOBBY
          </button>
        </main>
      );
    }
    return (
      <RateSpotsView
        spot={spot}
        spotIndex={spotIndex}
        spotCount={votingDeck.length}
        isSubmitting={voteSubmitting}
        onBack={() => setSubView('lobby')}
        onVote={handleVoteSpot}
      />
    );
  }

  // ==================== SUBVIEW 3: RESULTS PAGE (LIVE OR OFFICIAL) ====================
  if (subView === 'results') {
    return (
      <ResultsView
        rankedResults={rankedResults}
        spotCount={votingDeck.length}
        matchingAi={false}
        aiSummary={aiSummary}
        resultsAvailable={resultsAvailable}
        votingStatus={votingStatus}
        submittedMembers={submittedMembers}
        totalMembers={totalMembers}
        deadline={deadline}
        currentMemberVoteStatus={currentMemberVoteStatus}
        currentMemberVoteProgress={currentMember?.voteProgress || 0}
        startingNewRound={startingNewRound}
        onContinueVoting={() => {
          if ((currentMember?.voteProgress || 0) >= votingDeck.length) {
            handleFinishVoting();
          } else {
            setSpotIndex(currentMember?.voteProgress || 0);
            setSubView('rate');
          }
        }}
        onStartNewRound={handleStartNewRound}
        onOpenAnalytics={() => {
          setAnalyticsTab('prematch');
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
        votes={room?.votes || {}}
        aiSummary={aiSummary}
        analyticsTab={analyticsTab}
        resultsAvailable={resultsAvailable}
        votingStatus={votingStatus}
        submittedMembers={submittedMembers}
        totalMembers={totalMembers}
        deadline={deadline}
        onReturnToLobby={() => setSubView('lobby')}
        onChangeAnalyticsTab={setAnalyticsTab}
        onStartRating={() => {
          if (votingStatus === 'voting' && currentMemberVoteStatus === 'pending') {
            setSpotIndex(currentMember?.voteProgress || 0);
            setSubView('rate');
          } else {
            setSubView('lobby');
          }
        }}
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

      {/* Two-Column Wireframe Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))',
          gap: '1.5rem',
          alignItems: 'stretch',
        }}
      >
        {/* Left Column: Set Deadline + Add Members / Members List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <LobbyControls
            isHost={isHost}
            deadline={deadline}
            deadlineAt={room?.deadlineAt}
            isOfficial={votingStatus === 'completed'}
            resultsAvailable={resultsAvailable}
            votingStatus={votingStatus}
            deadlineReached={deadlineReached}
            allMembersReady={allMembersReady}
            readyMembers={readyMembers}
            totalMembers={totalMembers}
            onDeadlineChange={handleDeadlineChange}
            onStartVoting={handleStartVoting}
            onViewResults={handleOpenResults}
          />

          <MemberListPanel
            members={room?.members || []}
            currentUser={currentUser}
            isHost={isHost}
            editMembersMode={editMembersMode}
            onToggleEditMembers={() => setEditMembersMode(!editMembersMode)}
            onRemoveMember={handleRemoveMember}
            onAddMember={handleAddMember}
            inviteInput={inviteInput}
            onInviteInputChange={setInviteInput}
            inviting={inviting}
            isOfficial={votingStatus === 'completed'}
            votingStatus={votingStatus}
            readinessUpdating={updatingReadiness || savingPrefs}
            onReadyChange={handleToggleReady}
            localWantsByUser={
              currentUser?.name ? { [currentUser.name.toLowerCase()]: wantsToTry } : {}
            }
          />
        </div>

        {/* Right Column: 4 Preference Inputs */}
        {votingStatus === 'setup' ? (
          <MemberPreferencesForm
            formId="lobby-preferences-form"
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
            onLocationChange={(value) => {
              setPrefsSaved(false);
              handleLocationChange(value);
            }}
            onSubmit={handleSavePreferences}
          />
        ) : (
          <section className="cm-card" style={{ padding: '1.5rem' }} aria-live="polite">
            <h2 style={{ marginTop: 0, color: '#0f172a' }}>
              {votingStatus === 'voting' ? 'Voting is open' : 'Voting is closed'}
            </h2>
            <p style={{ color: '#475569', lineHeight: 1.6 }}>
              {votingStatus === 'voting'
                ? currentMemberVoteStatus === 'submitted'
                  ? 'Your votes are submitted. You can return to this lobby or view results while the group finishes.'
                  : 'Continue voting now, or return later. Your progress is saved.'
                : 'The group can review the final results and post-match analytics.'}
            </p>
            {votingStatus === 'voting' && (
              <p style={{ color: '#f97316', fontWeight: 800 }}>
                {submittedMembers} of {totalMembers} members finished voting
              </p>
            )}
          </section>
        )}
      </div>

      {/* Centered Primary CTA */}
      {votingStatus === 'setup' && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1.75rem' }}>
          <button
            type="submit"
            form="lobby-preferences-form"
            disabled={savingPrefs}
            className="cm-btn-orange"
            style={{ width: '100%', maxWidth: '460px', height: '50px', fontSize: '0.96rem' }}
          >
            {savingPrefs ? 'SAVING...' : prefsSaved ? 'PREFERENCES SAVED' : 'SAVE PREFERENCES'}
          </button>
        </div>
      )}

      {votingStatus === 'voting' && currentMemberVoteStatus === 'pending' && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1.5rem' }}>
          <button
            type="button"
            className="cm-btn-orange"
            style={{ width: '100%', maxWidth: '460px', height: '50px', fontSize: '0.96rem' }}
            onClick={() => {
              if ((currentMember?.voteProgress || 0) >= votingDeck.length) {
                handleFinishVoting();
              } else {
                setSpotIndex(currentMember?.voteProgress || 0);
                setSubView('rate');
              }
            }}
          >
            {(currentMember?.voteProgress || 0) >= votingDeck.length
              ? 'SUBMIT COMPLETED VOTE'
              : 'CONTINUE VOTING'}
          </button>
        </div>
      )}

      {/* Minimalist Bottom Bar: Group Analytics */}
      <div
        style={{
          marginTop: '1.75rem',
          paddingTop: '1.15rem',
          borderTop: '1.5px solid #fed7aa',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
        }}
      >
        <button
          type="button"
          className="cm-btn-outline"
          onClick={() => {
            setAnalyticsTab('prematch');
            setSubView('analytics');
          }}
        >
          GROUP ANALYTICS
        </button>
      </div>
    </main>
  );
}

export default RoomLobby;