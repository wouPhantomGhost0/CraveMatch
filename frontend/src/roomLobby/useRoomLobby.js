import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchRoom } from '../api';
import { matchesUser, normalizeSpot } from './roomUtils';

export function useRoomLobby({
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
}) {
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lobbyError, setLobbyError] = useState('');
  const initializedPrefsRef = useRef(false);

  const refreshRoom = useCallback(async () => {
    try {
      const data = await fetchRoom(roomCode);

      setRoom(data);
      setLobbyError('');

      if (data.deadline) {
        setDeadline(data.deadline);
        localStorage.setItem(`cm_deadline_${roomCode}`, data.deadline);
      }

      if (!initializedPrefsRef.current) {
        const savedLocalLocation = localStorage.getItem(`cm_location_${roomCode}`);
        if (!savedLocalLocation && data.location) {
          setLocationPref(data.location);
          localStorage.setItem(`cm_location_${roomCode}`, data.location);
        }

        if (Array.isArray(data.members)) {
          const me = data.members.find((member) => matchesUser(member, currentUser));
          if (me) {
            setBudget(me.budget || '');
            setCannotEat(me.cannotEat || []);
            if (!savedLocalLocation && me.location) {
              setLocationPref(me.location);
              localStorage.setItem(`cm_location_${roomCode}`, me.location);
            }
          }
        }

        initializedPrefsRef.current = true;
      }

      if (Array.isArray(data.topMatches) && data.topMatches.length > 0 && rankedResults.length === 0) {
        setRankedResults(data.topMatches.map(normalizeSpot));
      }
      if (data.aiSummary && !aiSummary) {
        setAiSummary(data.aiSummary);
      }
    } catch (error) {
      setLobbyError(error.message || 'Lost connection to server.');
    } finally {
      setLoading(false);
    }
  }, [
    aiSummary,
    currentUser,
    rankedResults.length,
    roomCode,
    setAiSummary,
    setBudget,
    setCannotEat,
    setDeadline,
    setLocationPref,
    setRankedResults,
  ]);

  useEffect(() => {
    initializedPrefsRef.current = false;
    const initialTimeout = setTimeout(refreshRoom, 0);
    const interval = setInterval(refreshRoom, 3500);
    return () => {
      clearTimeout(initialTimeout);
      clearInterval(interval);
    };
  }, [refreshRoom]);

  return {
    room,
    setRoom,
    loading,
    lobbyError,
    setLobbyError,
  };
}