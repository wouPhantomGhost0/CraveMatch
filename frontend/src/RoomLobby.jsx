import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Users,
  Copy,
  Check,
  UserPlus,
  Wallet,
  Ban,
  Plus,
  X,
  LogOut,
  Crown,
  ArrowLeft,
  Heart,
  MapPin,
  BarChart3,
  Clock,
  Edit3,
  Trash2,
  Play,
  Sparkles,
} from 'lucide-react';
import {
  fetchRestaurants,
  updateRoomSettings,
  submitSpotVote,
  computeRoomMatch,
} from './api';

const QUICK_RESTRICTIONS = ['Pork', 'Shellfish', 'Gluten', 'Peanuts', 'Dairy', 'Eggs', 'Spicy'];

const FALLBACK_SPOTS = [
  {
    id: 1,
    name: 'Mixed Temptation Chinese Restaurant, Davao City',
    shortName: 'Mixed Temptation Chinese Restaurant',
    location: 'Roxas Ave / Downtown, Davao City',
    distance: '3.4 km away',
    distanceKm: 3.4,
    priceRange: '₱280 – ₱550',
    avgPrice: 320,
    rating: 4.7,
    cuisine: 'Chinese & Dimsum',
    contains: ['shellfish', 'gluten', 'peanuts'],
    about: 'Authentic Cantonese dishes, dimsum baskets, and family-style platters great for group sharing.',
    image:
      'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 2,
    name: 'The American Backyard, Digos City',
    shortName: 'The American Backyard',
    location: 'Rizal Avenue, Digos City',
    distance: '1.1 km away',
    distanceKm: 1.1,
    priceRange: '₱250 – ₱480',
    avgPrice: 300,
    rating: 4.6,
    cuisine: 'American Grill & Burgers',
    contains: ['dairy', 'gluten', 'pork'],
    about: 'Wood-accented grill house known for smoky ribs, handcrafted burgers, and loaded fries.',
    image:
      'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 3,
    name: 'Baybayin',
    shortName: 'Baybayin',
    location: 'Coastal Road / Digos City',
    distance: '2.3 km away',
    distanceKm: 2.3,
    priceRange: '₱220 – ₱420',
    avgPrice: 260,
    rating: 4.5,
    cuisine: 'Modern Filipino',
    contains: ['shellfish'],
    about: 'Homegrown Filipino comfort dishes and local rice meals in a relaxed, breezy setting.',
    image:
      'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 4,
    name: 'The Nook, Digos City',
    shortName: 'The Nook, Digos City',
    location: 'Quezon Avenue, Digos City',
    distance: '1.8 km away',
    distanceKm: 1.8,
    priceRange: '₱200 – ₱390',
    avgPrice: 240,
    rating: 4.4,
    cuisine: 'Cafe & Comfort Food',
    contains: ['dairy', 'gluten', 'eggs'],
    about: 'Cozy neighborhood cafe serving pasta, rice bowls, iced coffee, and shareable snacks.',
    image:
      'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 5,
    name: "McDonald's, Digos City Branch",
    shortName: "McDonald's, Digos City",
    location: 'Rizal Avenue, Digos City',
    distance: '1.2 km away',
    distanceKm: 1.2,
    priceRange: '₱150 – ₱320',
    avgPrice: 180,
    rating: 4.3,
    cuisine: 'Fast Food',
    contains: ['gluten', 'dairy'],
    about: 'Quick, budget-friendly chicken meals, burgers, and group bundles right in town.',
    image:
      'https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 6,
    name: 'Davao Bayfront Seafood & Grill',
    shortName: 'Davao Bayfront Grill',
    location: 'Times Beach, Davao City',
    distance: '4.6 km away',
    distanceKm: 4.6,
    priceRange: '₱300 – ₱600',
    avgPrice: 360,
    rating: 4.6,
    cuisine: 'Seafood & BBQ',
    contains: ['shellfish'],
    about: 'Fresh grilled tuna panga, kinilaw, and seaside tables for big group dinners.',
    image:
      'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 7,
    name: 'Kanto Ramen & Gyoza House',
    shortName: 'Kanto Ramen House',
    location: 'Luna Street, Digos City',
    distance: '1.5 km away',
    distanceKm: 1.5,
    priceRange: '₱240 – ₱430',
    avgPrice: 280,
    rating: 4.4,
    cuisine: 'Japanese',
    contains: ['pork', 'gluten', 'eggs'],
    about: 'Rich tonkotsu and miso bowls with crispy pan-fried gyoza.',
    image:
      'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 8,
    name: 'Bricklane Woodfired Pizza & Pasta',
    shortName: 'Bricklane Woodfired Pizza',
    location: 'Obrero, Davao City',
    distance: '3.9 km away',
    distanceKm: 3.9,
    priceRange: '₱260 – ₱500',
    avgPrice: 310,
    rating: 4.5,
    cuisine: 'Italian',
    contains: ['dairy', 'gluten'],
    about: '14-inch hand-tossed pizzas and creamy baked pastas made for splitting with friends.',
    image:
      'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 9,
    name: 'Greenleaf Garden Bistro',
    shortName: 'Greenleaf Garden Bistro',
    location: 'Tres de Mayo, Digos City',
    distance: '2.0 km away',
    distanceKm: 2.0,
    priceRange: '₱210 – ₱400',
    avgPrice: 230,
    rating: 4.2,
    cuisine: 'Healthy & Salads',
    contains: ['peanuts'],
    about: 'Fresh grain bowls, grilled chicken wraps, and allergen-conscious plates.',
    image:
      'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 10,
    name: 'Seoul Kitchen Samgyup & Bibimbap',
    shortName: 'Seoul Kitchen',
    location: 'Torres Street, Davao City',
    distance: '4.1 km away',
    distanceKm: 4.1,
    priceRange: '₱299 – ₱549',
    avgPrice: 340,
    rating: 4.5,
    cuisine: 'Korean',
    contains: ['pork', 'gluten', 'spicy'],
    about: 'Unlimited Korean BBQ sets, sizzling bibimbap, and customizable side dishes.',
    image:
      'https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=900&q=80',
  },
];

const normalizeSpot = (spot) => ({
  ...spot,
  shortName: spot.shortName || spot.name,
  distance: spot.distance || `${spot.distanceKm ?? 1.5} km away`,
  priceRange: spot.priceRange || `₱${spot.avgPrice ?? 250}`,
  allergens: spot.allergens || spot.contains || [],
});

const matchesUser = (member, currentUser) => {
  if (!member || !currentUser) return false;
  const emailMatch =
    currentUser.email &&
    member.email &&
    member.email.toLowerCase() === currentUser.email.toLowerCase();
  const nameMatch =
    currentUser.name &&
    member.name &&
    member.name.toLowerCase() === currentUser.name.toLowerCase();
  return Boolean(emailMatch || nameMatch);
};

const parseBudgetNumber = (rawBudget) => {
  if (!rawBudget) return 350;
  const digits = String(rawBudget).replace(/[^0-9.]/g, '');
  const parsed = parseFloat(digits);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 350;
};

const isStrictGmailFormat = (email) => {
  const cleaned = String(email || '').trim().toLowerCase();
  if (!cleaned.endsWith('@gmail.com')) return false;
  const local = cleaned.slice(0, -10);
  if (local.length < 6 || local.length > 30) return false;
  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;
  return /^[a-z0-9.]+$/.test(local);
};

function RoomLobby({ roomCode, currentUser, onLeaveRoom, onSaveHistory }) {
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lobbyError, setLobbyError] = useState('');

  // Dining spots loaded from backend mapService
  const [diningSpots, setDiningSpots] = useState(() => FALLBACK_SPOTS.map(normalizeSpot));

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

  const initializedPrefs = useRef(false);

  // Load nearby restaurants from backend mapService
  useEffect(() => {
    let active = true;
    fetchRestaurants(10)
      .then((list) => {
        if (active && Array.isArray(list) && list.length > 0) {
          setDiningSpots(list.map(normalizeSpot));
        }
      })
      .catch(() => {
        // Keep fallback spots if backend restaurant endpoint is unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  const fetchRoom = useCallback(async () => {
    try {
      const response = await fetch(`http://localhost:5000/api/rooms/${roomCode}`);
      const data = await response.json();

      if (response.ok) {
        setRoom(data);
        setLobbyError('');

        if (data.deadline) {
          setDeadline(data.deadline);
          localStorage.setItem(`cm_deadline_${roomCode}`, data.deadline);
        }
        if (data.location && !initializedPrefs.current) {
          setLocationPref(data.location);
          localStorage.setItem(`cm_location_${roomCode}`, data.location);
        }
        if (Array.isArray(data.topMatches) && data.topMatches.length > 0 && rankedResults.length === 0) {
          setRankedResults(data.topMatches.map(normalizeSpot));
        }
        if (data.aiSummary && !aiSummary) {
          setAiSummary(data.aiSummary);
        }

        if (!initializedPrefs.current && Array.isArray(data.members)) {
          const me = data.members.find((m) => matchesUser(m, currentUser));
          if (me) {
            setBudget(me.budget || '');
            setCannotEat(me.cannotEat || []);
            initializedPrefs.current = true;
          }
        }
      } else {
        setLobbyError(data.message || 'Could not load room.');
      }
    } catch {
      setLobbyError('Lost connection to server.');
    } finally {
      setLoading(false);
    }
  }, [roomCode, currentUser, rankedResults.length, aiSummary]);

  useEffect(() => {
    initializedPrefs.current = false;
    setLoading(true);
    fetchRoom();
    const interval = setInterval(fetchRoom, 3500);
    return () => clearInterval(interval);
  }, [fetchRoom]);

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
      <main className="page-container">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1rem',
          }}
        >
          <button type="button" className="back-btn" onClick={() => setSubView('lobby')}>
            <ArrowLeft size={15} /> BACK TO LOBBY
          </button>
          <span
            style={{
              fontWeight: 800,
              fontSize: '1.05rem',
              color: '#f97316',
              background: '#ffffff',
              padding: '0.4rem 0.9rem',
              borderRadius: '10px',
              border: '1.5px solid #fed7aa',
            }}
          >
            {spotIndex + 1} / {diningSpots.length}
          </span>
        </div>

        <h1 className="page-title" style={{ marginBottom: '1.75rem' }}>
          RATE SPOTS
        </h1>

        <div
          className="cm-card"
          style={{
            padding: '2rem',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '1.75rem',
            alignItems: 'center',
          }}
        >
          {/* Left: Restaurant Name */}
          <div>
            <span
              style={{
                display: 'inline-block',
                fontSize: '0.75rem',
                fontWeight: 800,
                letterSpacing: '0.07em',
                textTransform: 'uppercase',
                color: '#f97316',
                marginBottom: '0.5rem',
              }}
            >
              {spot.cuisine}
            </span>
            <h2 style={{ fontSize: '1.65rem', lineHeight: 1.25, fontWeight: 800, color: '#0f172a' }}>
              {spot.name}
            </h2>
          </div>

          {/* Center: Restaurant Photo & YES / NO Controls */}
          <div style={{ textAlign: 'center' }}>
            <div
              style={{
                borderRadius: '16px',
                overflow: 'hidden',
                border: '2px solid #fed7aa',
                height: '240px',
                marginBottom: '1.35rem',
              }}
            >
              <img
                src={spot.image}
                alt={spot.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '2.5rem' }}>
              <button
                type="button"
                onClick={() => handleVoteSpot('yes')}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '0.4rem',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                <span
                  style={{
                    width: '62px',
                    height: '62px',
                    borderRadius: '50%',
                    background: '#f97316',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 8px 18px rgba(249, 115, 22, 0.32)',
                  }}
                >
                  <Heart size={28} fill="#ffffff" />
                </span>
                <span style={{ fontWeight: 800, fontSize: '0.9rem', color: '#0f172a' }}>YES</span>
              </button>

              <button
                type="button"
                onClick={() => handleVoteSpot('no')}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '0.4rem',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                <span
                  style={{
                    width: '62px',
                    height: '62px',
                    borderRadius: '50%',
                    background: '#ffffff',
                    color: '#dc2626',
                    border: '2px solid #fecaca',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 6px 14px rgba(15, 23, 42, 0.06)',
                  }}
                >
                  <X size={28} />
                </span>
                <span style={{ fontWeight: 800, fontSize: '0.9rem', color: '#0f172a' }}>NO</span>
              </button>
            </div>
          </div>

          {/* Right: Information Panel */}
          <div
            style={{
              background: '#fffaf5',
              border: '1.5px solid #fed7aa',
              borderRadius: '14px',
              padding: '1.25rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.65rem',
            }}
          >
            <h3
              style={{
                fontSize: '0.95rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: '#f97316',
              }}
            >
              Information
            </h3>
            <div style={{ fontSize: '0.9rem', color: '#334155' }}>
              <strong>Location:</strong> {spot.location}
            </div>
            <div style={{ fontSize: '0.9rem', color: '#334155' }}>
              <strong>Distance:</strong> {spot.distance}
            </div>
            <div style={{ fontSize: '0.9rem', color: '#334155' }}>
              <strong>Price Range:</strong>{' '}
              <span style={{ color: '#059669', fontWeight: 700 }}>{spot.priceRange}</span>
            </div>
            <div style={{ fontSize: '0.88rem', color: '#475569', lineHeight: 1.5 }}>
              <strong>About:</strong> {spot.about}
            </div>
          </div>
        </div>
      </main>
    );
  }

  // ==================== SUBVIEW 3: RESULTS PAGE (10/10) ====================
  if (subView === 'results') {
    const topMatches = rankedResults.slice(0, 5);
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
            {diningSpots.length} / {diningSpots.length}
          </span>
        </div>

        <h1 className="page-title" style={{ marginBottom: '1.75rem' }}>
          RESULTS
        </h1>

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

        {/* Gemini AI Recommendation Explanation */}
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
          <button
            type="button"
            className="cm-btn-orange"
            onClick={() => {
              setAnalyticsTab('postmatch');
              setSubView('analytics');
            }}
          >
            <BarChart3 size={18} /> GROUP ANALYTICS
          </button>

          <button type="button" className="cm-btn-outline" onClick={() => setSubView('lobby')}>
            <ArrowLeft size={17} /> RETURN TO LOBBY
          </button>
        </div>
      </main>
    );
  }

  // ==================== SUBVIEW 4: GROUP ANALYTICS (PREMATCH & POSTMATCH) ====================
  if (subView === 'analytics') {
    const members = room?.members || [];
    const totalMembers = Math.max(1, members.length);

    // 1. Dynamic Allergens & Restrictions (includes custom entries like "shrimp")
    const restrictionMap = {};
    members.forEach((m) => {
      (m.cannotEat || []).forEach((item) => {
        const clean = item.trim();
        if (!clean) return;
        const key = clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
        restrictionMap[key] = (restrictionMap[key] || 0) + 1;
      });
    });

    const dynamicAllergens = Object.entries(restrictionMap).map(([label, count]) => ({
      label,
      count,
    }));
    const fallbackAllergens = ['Pork', 'Shellfish', 'Gluten', 'Peanuts'].map((label) => ({
      label,
      count: 0,
    }));
    const allergenChartData =
      dynamicAllergens.length > 0 ? dynamicAllergens.slice(0, 6) : fallbackAllergens;

    // 2. Budget Metrics & Sweet Spot
    const budgets = members.map((m) => parseBudgetNumber(m.budget));
    const minB = budgets.length ? Math.min(...budgets) : 300;
    const maxB = budgets.length ? Math.max(...budgets) : 450;
    const avgB = budgets.length
      ? Math.round(budgets.reduce((sum, val) => sum + val, 0) / budgets.length)
      : 350;
    const chartMaxBudget = Math.max(maxB, 500);

    // 3. Safe Spot Eligibility Funnel (Allergens + Budget)
    const allRestrictionsLower = Object.keys(restrictionMap).map((r) => r.toLowerCase());
    const fullySafeSpots = diningSpots.filter((s) => {
      const hasAllergen = (s.allergens || []).some((a) =>
        allRestrictionsLower.includes(a.toLowerCase())
      );
      const withinBudget = (s.avgPrice || 250) <= minB;
      return !hasAllergen && withinBudget;
    });
    const allergenSafeOnly = diningSpots.filter((s) => {
      const hasAllergen = (s.allergens || []).some((a) =>
        allRestrictionsLower.includes(a.toLowerCase())
      );
      return !hasAllergen && (s.avgPrice || 250) > minB;
    });
    const restrictedSpotsCount = Math.max(
      0,
      diningSpots.length - fullySafeSpots.length - allergenSafeOnly.length
    );

    // 4. Group Compatibility Breakdown
    const spreadPenalty = Math.min(20, Math.round((maxB - minB) / 25));
    const allergenPenalty = Math.min(15, allRestrictionsLower.length * 4);
    const compatibilityPct = Math.max(60, 98 - spreadPenalty - allergenPenalty);
    const budgetAlignPct = Math.max(55, 100 - spreadPenalty * 2);
    const safetyAlignPct = Math.round(
      ((diningSpots.length - restrictedSpotsCount) / Math.max(1, diningSpots.length)) * 100
    );

    // 5. Postmatch Dynamic Metrics
    const effectiveRanked =
      rankedResults.length > 0
        ? rankedResults
        : diningSpots.map((s) => ({ ...s, matchScore: 70 }));

    // Dynamic Cuisine & Craving Breakdown from rankedResults & votes
    const cuisineGroups = {};
    effectiveRanked.forEach((spot) => {
      const cat = spot.cuisine || 'Local Dining';
      if (!cuisineGroups[cat]) {
        cuisineGroups[cat] = { totalScore: 0, count: 0, yesVotes: 0 };
      }
      cuisineGroups[cat].totalScore += spot.matchScore || 65;
      cuisineGroups[cat].count += 1;
      if (votes[spot.id] === 'yes') {
        cuisineGroups[cat].yesVotes += 1;
      }
    });

    const cuisineBreakdown = Object.entries(cuisineGroups)
      .map(([label, stats]) => {
        const baseAvg = Math.round(stats.totalScore / stats.count);
        const voteBoost = stats.yesVotes * 4;
        return {
          label,
          pct: Math.min(99, Math.max(40, baseAvg + voteBoost)),
        };
      })
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 5);

    // Vote Totals & Consensus vs. Contention
    const yesVoteCount = Object.values(votes).filter((v) => v === 'yes').length;
    const noVoteCount = Object.values(votes).filter((v) => v === 'no').length;
    const totalCastVotes = yesVoteCount + noVoteCount;
    const approvalRatePct =
      totalCastVotes > 0 ? Math.round((yesVoteCount / totalCastVotes) * 100) : 60;

    const unanimousPicks = effectiveRanked
      .filter((s) => votes[s.id] === 'yes' || (s.matchScore || 0) >= 80)
      .slice(0, 3);
    const splitPicks = effectiveRanked
      .filter((s) => votes[s.id] !== 'yes' && (s.matchScore || 0) < 80)
      .slice(0, 3);

    return (
      <main className="page-container">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1.25rem',
          }}
        >
          <button type="button" className="back-btn" onClick={() => setSubView('lobby')}>
            <ArrowLeft size={15} /> RETURN TO LOBBY
          </button>

          <div
            style={{
              display: 'inline-flex',
              background: '#ffffff',
              padding: '4px',
              borderRadius: '12px',
              border: '1.5px solid #fed7aa',
            }}
          >
            <button
              type="button"
              onClick={() => setAnalyticsTab('prematch')}
              style={{
                padding: '0.5rem 1.15rem',
                borderRadius: '8px',
                border: 'none',
                fontWeight: 800,
                fontSize: '0.84rem',
                cursor: 'pointer',
                background: analyticsTab === 'prematch' ? '#f97316' : 'transparent',
                color: analyticsTab === 'prematch' ? '#ffffff' : '#475569',
              }}
            >
              PREMATCH
            </button>
            <button
              type="button"
              onClick={() => setAnalyticsTab('postmatch')}
              style={{
                padding: '0.5rem 1.15rem',
                borderRadius: '8px',
                border: 'none',
                fontWeight: 800,
                fontSize: '0.84rem',
                cursor: 'pointer',
                background: analyticsTab === 'postmatch' ? '#f97316' : 'transparent',
                color: analyticsTab === 'postmatch' ? '#ffffff' : '#475569',
              }}
            >
              POSTMATCH
            </button>
          </div>
        </div>

        <h1 className="page-title" style={{ marginBottom: '1.75rem' }}>
          GROUP ANALYTICS - {roomCode} LOBBY
        </h1>

        {analyticsTab === 'prematch' ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
              gap: '1.5rem',
            }}
          >
            {/* CHART 1: Group Compatibility Donut + Sub-Metric Bars */}
            <div className="cm-card" style={{ padding: '1.5rem' }}>
              <h3
                style={{
                  fontSize: '0.92rem',
                  fontWeight: 800,
                  letterSpacing: '0.05em',
                  marginBottom: '1.1rem',
                  textAlign: 'center',
                }}
              >
                GROUP COMPATIBILITY
              </h3>
              <div
                style={{
                  width: '144px',
                  height: '144px',
                  borderRadius: '50%',
                  margin: '0 auto',
                  background: `conic-gradient(#f97316 0% ${compatibilityPct}%, #fed7aa ${compatibilityPct}% 100%)`,
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <div
                  style={{
                    width: '108px',
                    height: '108px',
                    borderRadius: '50%',
                    background: '#ffffff',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: '1.8rem',
                    fontWeight: 900,
                    color: '#0f172a',
                  }}
                >
                  {compatibilityPct}%
                </div>
              </div>
              <p
                style={{
                  fontSize: '0.82rem',
                  color: '#64748b',
                  marginTop: '0.85rem',
                  textAlign: 'center',
                }}
              >
                Based on {totalMembers} member(s) in {locationPref}
              </p>

              {/* Compatibility Sub-Factors */}
              <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      color: '#475569',
                    }}
                  >
                    <span>Budget Alignment</span>
                    <span style={{ color: '#059669' }}>{budgetAlignPct}%</span>
                  </div>
                  <div style={{ height: '7px', borderRadius: '999px', background: '#f1f5f9' }}>
                    <div
                      style={{
                        width: `${budgetAlignPct}%`,
                        height: '100%',
                        borderRadius: '999px',
                        background: '#10b981',
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      color: '#475569',
                    }}
                  >
                    <span>Menu Allergy Safety</span>
                    <span style={{ color: '#f97316' }}>{safetyAlignPct}%</span>
                  </div>
                  <div style={{ height: '7px', borderRadius: '999px', background: '#f1f5f9' }}>
                    <div
                      style={{
                        width: `${safetyAlignPct}%`,
                        height: '100%',
                        borderRadius: '999px',
                        background: '#f97316',
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* CHART 2: Dynamic Dietary Preferences & Allergens Column Chart */}
            <div className="cm-card" style={{ padding: '1.5rem' }}>
              <h3
                style={{
                  fontSize: '0.92rem',
                  fontWeight: 800,
                  letterSpacing: '0.05em',
                  marginBottom: '0.35rem',
                }}
              >
                DIETARY PREFERENCES &amp; ALLERGENS
              </h3>
              <p style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '1rem' }}>
                {dynamicAllergens.length > 0
                  ? 'Active restrictions flagged by lobby members'
                  : 'No allergies restricted yet — showing common allergens'}
              </p>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${allergenChartData.length}, 1fr)`,
                  gap: '0.65rem',
                  alignItems: 'end',
                  height: '175px',
                  paddingTop: '0.75rem',
                }}
              >
                {allergenChartData.map((item) => {
                  const pct = Math.max(16, Math.round((item.count / totalMembers) * 100));
                  return (
                    <div
                      key={item.label}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        height: '100%',
                        justifyContent: 'flex-end',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '0.74rem',
                          fontWeight: 800,
                          color: item.count > 0 ? '#f97316' : '#94a3b8',
                          marginBottom: '0.3rem',
                        }}
                      >
                        {item.count}/{totalMembers}
                      </span>
                      <div
                        style={{
                          width: '36px',
                          height: `${pct}%`,
                          background: item.count > 0 ? '#f97316' : '#fed7aa',
                          borderRadius: '8px 8px 0 0',
                          transition: 'height 0.3s',
                        }}
                      />
                      <span
                        style={{
                          fontSize: '0.73rem',
                          fontWeight: 700,
                          color: '#334155',
                          marginTop: '0.45rem',
                          textAlign: 'center',
                        }}
                      >
                        Avoid {item.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* CHART 3: Spot Eligibility Funnel (Stacked Bar + Breakdown) */}
            <div className="cm-card" style={{ padding: '1.5rem' }}>
              <h3
                style={{
                  fontSize: '0.92rem',
                  fontWeight: 800,
                  letterSpacing: '0.05em',
                  marginBottom: '0.35rem',
                }}
              >
                SAFE SPOT ELIGIBILITY FUNNEL
              </h3>
              <p style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '1.1rem' }}>
                How {diningSpots.length} nearby spots filter against group constraints
              </p>

              {/* Stacked Horizontal Bar */}
              <div
                style={{
                  display: 'flex',
                  height: '24px',
                  borderRadius: '999px',
                  overflow: 'hidden',
                  background: '#f1f5f9',
                  marginBottom: '1.1rem',
                }}
              >
                <div
                  style={{
                    width: `${(fullySafeSpots.length / diningSpots.length) * 100}%`,
                    background: '#10b981',
                  }}
                  title="Budget & Allergy Safe"
                />
                <div
                  style={{
                    width: `${(allergenSafeOnly.length / diningSpots.length) * 100}%`,
                    background: '#f97316',
                  }}
                  title="Allergy Safe, Above Min Budget"
                />
                <div
                  style={{
                    width: `${(restrictedSpotsCount / diningSpots.length) * 100}%`,
                    background: '#fecaca',
                  }}
                  title="Contains Restricted Allergen"
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.84rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700 }}>
                    <span
                      style={{
                        width: '11px',
                        height: '11px',
                        borderRadius: '3px',
                        background: '#10b981',
                      }}
                    />
                    Budget &amp; Allergy Safe
                  </span>
                  <strong style={{ color: '#059669' }}>
                    {fullySafeSpots.length} / {diningSpots.length} spots
                  </strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700 }}>
                    <span
                      style={{
                        width: '11px',
                        height: '11px',
                        borderRadius: '3px',
                        background: '#f97316',
                      }}
                    />
                    Safe Menu, Over ₱{minB} Budget
                  </span>
                  <strong style={{ color: '#f97316' }}>
                    {allergenSafeOnly.length} / {diningSpots.length} spots
                  </strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700 }}>
                    <span
                      style={{
                        width: '11px',
                        height: '11px',
                        borderRadius: '3px',
                        background: '#fca5a5',
                      }}
                    />
                    Filtered Out by Allergies
                  </span>
                  <strong style={{ color: '#dc2626' }}>
                    {restrictedSpotsCount} / {diningSpots.length} spots
                  </strong>
                </div>
              </div>
            </div>

            {/* CHART 4: Price vs. Distance Scatter Plot (SVG) */}
            <div className="cm-card" style={{ padding: '1.5rem' }}>
              <h3
                style={{
                  fontSize: '0.92rem',
                  fontWeight: 800,
                  letterSpacing: '0.05em',
                  marginBottom: '0.35rem',
                }}
              >
                SPOT PRICE VS. DISTANCE MAP
              </h3>
              <p style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '0.75rem' }}>
                Green zone marks spots within ₱{minB} group budget
              </p>

              <svg
                viewBox="0 0 320 175"
                style={{
                  width: '100%',
                  height: '175px',
                  background: '#fffaf5',
                  borderRadius: '12px',
                  border: '1px solid #fed7aa',
                }}
              >
                {/* Green Budget Ceiling Zone */}
                {(() => {
                  const maxPlotPrice = 450;
                  const budgetY = 145 - Math.min(125, Math.max(15, (minB / maxPlotPrice) * 125));
                  return (
                    <>
                      <rect
                        x="36"
                        y={budgetY}
                        width="268"
                        height={145 - budgetY}
                        fill="#ecfdf5"
                      />
                      <line
                        x1="36"
                        y1={budgetY}
                        x2="304"
                        y2={budgetY}
                        stroke="#10b981"
                        strokeDasharray="4 3"
                        strokeWidth="1.5"
                      />
                      <text x="242" y={budgetY - 4} fontSize="9" fontWeight="700" fill="#059669">
                        ₱{minB} limit
                      </text>
                    </>
                  );
                })()}

                {/* Axes */}
                <line x1="36" y1="15" x2="36" y2="145" stroke="#cbd5e1" strokeWidth="1.2" />
                <line x1="36" y1="145" x2="304" y2="145" stroke="#cbd5e1" strokeWidth="1.2" />
                <text x="8" y="24" fontSize="9" fill="#64748b">
                  ₱450
                </text>
                <text x="8" y="145" fontSize="9" fill="#64748b">
                  ₱100
                </text>
                <text x="38" y="162" fontSize="9" fill="#64748b">
                  0 km
                </text>
                <text x="272" y="162" fontSize="9" fill="#64748b">
                  5 km+
                </text>

                {/* Restaurant Dots */}
                {diningSpots.map((spot) => {
                  const dist = Math.min(5, Number(spot.distanceKm) || 2);
                  const price = Math.min(450, Math.max(100, Number(spot.avgPrice) || 250));
                  const cx = 44 + (dist / 5) * 250;
                  const cy = 145 - ((price - 100) / 350) * 120;
                  const withinBudget = price <= minB;
                  return (
                    <g key={spot.id}>
                      <circle
                        cx={cx}
                        cy={cy}
                        r="5.5"
                        fill={withinBudget ? '#10b981' : '#f97316'}
                        stroke="#ffffff"
                        strokeWidth="1.5"
                      />
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* CHART 5: Budget Range & Group Sweet Spot Horizontal Bars */}
            <div className="cm-card" style={{ padding: '1.5rem', gridColumn: '1 / -1' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                  marginBottom: '1rem',
                }}
              >
                <h3 style={{ fontSize: '0.92rem', fontWeight: 800, letterSpacing: '0.05em', margin: 0 }}>
                  BUDGET RANGE &amp; GROUP SWEET SPOT (PHP)
                </h3>

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span
                    style={{
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      padding: '0.25rem 0.65rem',
                      borderRadius: '8px',
                      background: '#ecfdf5',
                      color: '#059669',
                    }}
                  >
                    Sweet Spot: ₱{minB}
                  </span>
                  <span
                    style={{
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      padding: '0.25rem 0.65rem',
                      borderRadius: '8px',
                      background: '#fff7ed',
                      color: '#f97316',
                    }}
                  >
                    Group Avg: ₱{avgB}
                  </span>
                  <span
                    style={{
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      padding: '0.25rem 0.65rem',
                      borderRadius: '8px',
                      background: '#f1f5f9',
                      color: '#475569',
                    }}
                  >
                    Max: ₱{maxB}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {members.map((m, idx) => {
                  const val = parseBudgetNumber(m.budget);
                  const barWidth = Math.min(
                    100,
                    Math.max(12, Math.round((val / chartMaxBudget) * 100))
                  );
                  return (
                    <div
                      key={`${m.name}-${idx}`}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '120px 1fr 90px',
                        alignItems: 'center',
                        gap: '0.85rem',
                      }}
                    >
                      <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0f172a' }}>
                        {m.name}
                      </span>
                      <div
                        style={{
                          height: '16px',
                          borderRadius: '999px',
                          background: '#fff7ed',
                          border: '1px solid #fed7aa',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${barWidth}%`,
                            height: '100%',
                            background: 'linear-gradient(90deg, #f97316 0%, #10b981 100%)',
                          }}
                        />
                      </div>
                      <span style={{ fontWeight: 800, fontSize: '0.86rem', color: '#059669' }}>
                        ₱{val.toFixed(0)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* ==================== POSTMATCH ANALYTICS (5 CHARTS & GRAPHS) ==================== */
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
              gap: '1.5rem',
            }}
          >
            {/* POSTMATCH CHART 1: Top 5 Match Score Comparison Bar Chart */}
            <div className="cm-card" style={{ padding: '1.5rem' }}>
              <h3 style={{ fontSize: '0.92rem', fontWeight: 800, marginBottom: '1rem' }}>
                TOP 5 MATCH SCORE COMPARISON
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {effectiveRanked.slice(0, 5).map((spot, idx) => (
                  <div key={spot.id}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.83rem',
                        fontWeight: 700,
                        marginBottom: '0.25rem',
                      }}
                    >
                      <span>
                        #{idx + 1} {spot.shortName}
                      </span>
                      <span style={{ color: idx === 0 ? '#f97316' : '#059669' }}>
                        {spot.matchScore}%
                      </span>
                    </div>
                    <div
                      style={{
                        height: '12px',
                        borderRadius: '999px',
                        background: '#f1f5f9',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${spot.matchScore}%`,
                          height: '100%',
                          background: idx === 0 ? '#f97316' : '#10b981',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* POSTMATCH CHART 2: Dynamic Cuisine & Craving Breakdown */}
            <div className="cm-card" style={{ padding: '1.5rem' }}>
              <h3 style={{ fontSize: '0.92rem', fontWeight: 800, marginBottom: '1rem' }}>
                CUISINE &amp; CRAVING BREAKDOWN
              </h3>
              {cuisineBreakdown.map((c) => (
                <div key={c.label} style={{ marginBottom: '0.75rem' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.84rem',
                      fontWeight: 700,
                      marginBottom: '0.25rem',
                    }}
                  >
                    <span>{c.label}</span>
                    <span style={{ color: '#059669' }}>{c.pct}%</span>
                  </div>
                  <div
                    style={{
                      height: '12px',
                      borderRadius: '999px',
                      background: '#ecfdf5',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${c.pct}%`,
                        height: '100%',
                        background: '#10b981',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* POSTMATCH CHART 3: Group Approval Donut + Individual Member Ratings */}
            <div className="cm-card" style={{ padding: '1.5rem' }}>
              <h3 style={{ fontSize: '0.92rem', fontWeight: 800, marginBottom: '1rem' }}>
                GROUP APPROVAL &amp; MEMBER RATINGS
              </h3>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  marginBottom: '1.15rem',
                  padding: '0.75rem',
                  borderRadius: '12px',
                  background: '#fffaf5',
                  border: '1px solid #fed7aa',
                }}
              >
                <div
                  style={{
                    width: '68px',
                    height: '68px',
                    borderRadius: '50%',
                    flexShrink: 0,
                    background: `conic-gradient(#10b981 0% ${approvalRatePct}%, #fecaca ${approvalRatePct}% 100%)`,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <div
                    style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '50%',
                      background: '#ffffff',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: '0.88rem',
                      fontWeight: 900,
                      color: '#0f172a',
                    }}
                  >
                    {approvalRatePct}%
                  </div>
                </div>
                <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                  <div style={{ fontWeight: 800, color: '#0f172a' }}>YES vs. NO Swipe Split</div>
                  <div>
                    {yesVoteCount} YES &bull; {noVoteCount} NO ({totalCastVotes || diningSpots.length}{' '}
                    rated)
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {members.map((m, idx) => {
                  const approvedCount = yesVoteCount > 0 ? yesVoteCount : 6;
                  const pct = Math.min(
                    100,
                    Math.round((approvedCount / diningSpots.length) * 100)
                  );
                  return (
                    <div key={`${m.name}-${idx}`}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '0.84rem',
                          fontWeight: 700,
                          marginBottom: '0.25rem',
                        }}
                      >
                        <span>@{m.name}</span>
                        <span style={{ color: '#f97316' }}>
                          {approvedCount}/{diningSpots.length} Approved
                        </span>
                      </div>
                      <div
                        style={{
                          height: '11px',
                          borderRadius: '999px',
                          background: '#f1f5f9',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${pct}%`,
                            height: '100%',
                            background: '#f97316',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* POSTMATCH CHART 4: Price vs. Match Value Scatter Plot (SVG) */}
            <div className="cm-card" style={{ padding: '1.5rem' }}>
              <h3 style={{ fontSize: '0.92rem', fontWeight: 800, marginBottom: '0.35rem' }}>
                PRICE VS. MATCH VALUE MATRIX
              </h3>
              <p style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '0.75rem' }}>
                Top-left dots offer highest match score at lowest cost
              </p>

              <svg
                viewBox="0 0 320 175"
                style={{
                  width: '100%',
                  height: '175px',
                  background: '#fffaf5',
                  borderRadius: '12px',
                  border: '1px solid #fed7aa',
                }}
              >
                <line x1="36" y1="15" x2="36" y2="145" stroke="#cbd5e1" strokeWidth="1.2" />
                <line x1="36" y1="145" x2="304" y2="145" stroke="#cbd5e1" strokeWidth="1.2" />
                <line
                  x1="36"
                  y1="80"
                  x2="304"
                  y2="80"
                  stroke="#e2e8f0"
                  strokeDasharray="3 3"
                />
                <text x="6" y="24" fontSize="9" fill="#64748b">
                  100%
                </text>
                <text x="10" y="145" fontSize="9" fill="#64748b">
                  40%
                </text>
                <text x="38" y="162" fontSize="9" fill="#64748b">
                  ₱150
                </text>
                <text x="272" y="162" fontSize="9" fill="#64748b">
                  ₱450
                </text>

                {effectiveRanked.slice(0, 6).map((spot, idx) => {
                  const price = Math.min(450, Math.max(150, Number(spot.avgPrice) || 250));
                  const score = Math.min(100, Math.max(40, Number(spot.matchScore) || 65));
                  const cx = 44 + ((price - 150) / 300) * 245;
                  const cy = 145 - ((score - 40) / 60) * 120;
                  return (
                    <g key={spot.id}>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={idx === 0 ? '7' : '5.5'}
                        fill={idx === 0 ? '#f97316' : '#10b981'}
                        stroke="#ffffff"
                        strokeWidth="1.5"
                      />
                      <text x={cx + 8} y={cy + 3} fontSize="8.5" fontWeight="700" fill="#334155">
                        #{idx + 1}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* POSTMATCH CHART 5: Consensus vs. Contention + AI Top Match Summary */}
            <div className="cm-card" style={{ padding: '1.5rem', gridColumn: '1 / -1' }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: '1.25rem',
                }}
              >
                <div>
                  <h3 style={{ fontSize: '0.92rem', fontWeight: 800, marginBottom: '0.65rem' }}>
                    TOP MATCH AI SUMMARY
                  </h3>
                  <p style={{ fontSize: '0.92rem', color: '#334155', lineHeight: 1.6, margin: 0 }}>
                    {aiSummary ? (
                      aiSummary
                    ) : (
                      <>
                        Your lobby <strong>{roomCode}</strong> achieved a top restaurant consensus of{' '}
                        <strong style={{ color: '#f97316' }}>
                          {effectiveRanked[0]?.matchScore || 94}%
                        </strong>{' '}
                        for{' '}
                        <strong>
                          {effectiveRanked[0]?.shortName || 'Mixed Temptation Chinese Restaurant'}
                        </strong>
                        .
                      </>
                    )}
                  </p>
                </div>

                <div
                  style={{
                    background: '#fffaf5',
                    border: '1px solid #fed7aa',
                    borderRadius: '12px',
                    padding: '1rem',
                  }}
                >
                  <div
                    style={{
                      fontSize: '0.8rem',
                      fontWeight: 800,
                      color: '#059669',
                      marginBottom: '0.35rem',
                    }}
                  >
                    UNANIMOUS / STRONG PICKS
                  </div>
                  <div style={{ fontSize: '0.84rem', color: '#334155', marginBottom: '0.75rem' }}>
                    {unanimousPicks.length > 0
                      ? unanimousPicks.map((s) => s.shortName).join(' • ')
                      : 'Complete rating to reveal unanimous picks'}
                  </div>

                  <div
                    style={{
                      fontSize: '0.8rem',
                      fontWeight: 800,
                      color: '#f97316',
                      marginBottom: '0.35rem',
                    }}
                  >
                    RUNNER-UP / SPLIT OPTIONS
                  </div>
                  <div style={{ fontSize: '0.84rem', color: '#475569' }}>
                    {splitPicks.length > 0
                      ? splitPicks.map((s) => `${s.shortName} (${s.matchScore}%)`).join(' • ')
                      : 'None'}
                  </div>
                </div>
              </div>

              {rankedResults.length === 0 && (
                <button
                  type="button"
                  className="cm-btn-orange"
                  style={{ marginTop: '1rem', width: '100%' }}
                  onClick={() => setSubView('rate')}
                >
                  Start Rating {diningSpots.length} Spots Now
                </button>
              )}
            </div>
          </div>
        )}
      </main>
    );
  }

  // ==================== SUBVIEW 1: LOBBY ROOM (HOST & MEMBER) ====================
  return (
    <main className="page-container">
      {/* Top Bar: Back + Lobby Title + Copy/Leave */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        <button type="button" className="back-btn" onClick={onLeaveRoom}>
          <ArrowLeft size={15} /> BACK
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <h1 className="page-title" style={{ margin: 0 }}>
            {roomCode} LOBBY
          </h1>
          <button
            type="button"
            onClick={handleCopyCode}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              height: '36px',
              padding: '0 0.85rem',
              borderRadius: '10px',
              border: copied ? '1.5px solid #a7f3d0' : '1.5px solid #fed7aa',
              background: copied ? '#ecfdf5' : '#ffffff',
              color: copied ? '#059669' : '#f97316',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? 'COPIED' : 'COPY CODE'}
          </button>
        </div>

        <button
          type="button"
          onClick={handlePermanentLeave}
          disabled={leaving}
          className="back-btn"
          style={{ borderColor: '#fecaca', background: '#fef2f2', color: '#dc2626' }}
        >
          <LogOut size={14} /> {leaving ? 'LEAVING...' : 'LEAVE'}
        </button>
      </div>

      {lobbyError && <div className="error-banner">{lobbyError}</div>}

      {/* Top Host / Member Controls Row */}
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
          <form onSubmit={handleAddMember} className="cm-card" style={{ padding: '1.25rem' }}>
            <label className="field-label">ADD PEOPLE (REGISTERED GMAIL ONLY)</label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                type="email"
                className="cm-input"
                placeholder="Enter registered @gmail.com"
                value={inviteInput}
                onChange={(e) => setInviteInput(e.target.value)}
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
              You joined <strong>{room?.host}&apos;s</strong> dining room. Set your budget,
              allergies, and location below.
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
              onChange={(e) => handleDeadlineChange(e.target.value)}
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

      {/* Main Two-Column Lobby Workspace */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))',
          gap: '1.5rem',
        }}
      >
        {/* LEFT: MEMBERS LIST & EDIT MEMBERS (HOST) */}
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
                {room?.members?.length || 0})
              </h3>

              {isHost && (
                <button
                  type="button"
                  onClick={() => setEditMembersMode(!editMembersMode)}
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
              {room?.members?.map((member, index) => {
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
                            onClick={() => handleRemoveMember(member)}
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
            onClick={() => {
              setAnalyticsTab('prematch');
              setSubView('analytics');
            }}
          >
            <BarChart3 size={17} /> GROUP ANALYTICS
          </button>
        </div>

        {/* RIGHT: YOUR PREFERRED BUDGET, ALLERGIES, LOCATION & SAVE & START MATCHING */}
        <form onSubmit={handleSaveAndStartMatching} className="cm-card" style={{ padding: '1.5rem' }}>
          {/* Preferred Budget */}
          <div style={{ marginBottom: '1.25rem' }}>
            <label className="field-label">
              <Wallet size={15} style={{ verticalAlign: 'middle', color: '#f97316' }} /> YOUR
              PREFERRED BUDGET
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                className="cm-input"
                style={{ paddingRight: '3.5rem' }}
                placeholder="0.00"
                value={budget}
                onChange={(e) => {
                  setBudget(e.target.value);
                  setPrefsSaved(false);
                }}
              />
              <span
                style={{
                  position: 'absolute',
                  right: '14px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  fontWeight: 800,
                  fontSize: '0.85rem',
                  color: '#64748b',
                }}
              >
                PHP
              </span>
            </div>
          </div>

          {/* Allergies */}
          <div style={{ marginBottom: '1.25rem' }}>
            <label className="field-label">
              <Ban size={15} style={{ verticalAlign: 'middle', color: '#dc2626' }} /> ALLERGIES
            </label>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.6rem' }}>
              <input
                type="text"
                className="cm-input"
                placeholder="shellfish, pork, gluten, etc."
                value={foodInput}
                onChange={(e) => setFoodInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addRestriction(foodInput);
                  }
                }}
              />
              <button
                type="button"
                className="cm-btn-dark"
                onClick={() => addRestriction(foodInput)}
              >
                <Plus size={16} /> ADD
              </button>
            </div>

            {/* Quick Tap Restriction Chips */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.65rem' }}>
              {QUICK_RESTRICTIONS.map((item) => {
                const active = cannotEat.some((x) => x.toLowerCase() === item.toLowerCase());
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => (active ? removeRestriction(item) : addRestriction(item))}
                    style={{
                      height: '28px',
                      padding: '0 0.65rem',
                      borderRadius: '8px',
                      border: active ? '1.5px solid #fca5a5' : '1.5px solid #e2e8f0',
                      background: active ? '#fef2f2' : '#ffffff',
                      color: active ? '#dc2626' : '#64748b',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {active ? `✓ ${item}` : `+ ${item}`}
                  </button>
                );
              })}
            </div>

            {cannotEat.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {cannotEat.map((item) => (
                  <span
                    key={item}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      background: '#fee2e2',
                      color: '#b91c1c',
                      padding: '0.2rem 0.6rem',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                    }}
                  >
                    {item}
                    <button
                      type="button"
                      onClick={() => removeRestriction(item)}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: '#b91c1c',
                        cursor: 'pointer',
                        display: 'flex',
                      }}
                    >
                      <X size={13} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Location */}
          <div style={{ marginBottom: '1.5rem' }}>
            <label className="field-label">
              <MapPin size={15} style={{ verticalAlign: 'middle', color: '#f97316' }} /> LOCATION
            </label>
            <input
              type="text"
              className="cm-input"
              placeholder="eg. Digos City, Davao City, etc."
              value={locationPref}
              onChange={(e) => handleLocationChange(e.target.value)}
            />
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <button
              type="submit"
              disabled={savingPrefs}
              className="cm-btn-orange"
              style={{ width: '100%' }}
            >
              <Play size={17} />
              {savingPrefs ? 'SAVING...' : 'SAVE & START MATCHING'}
            </button>

            <button
              type="button"
              onClick={savePreferencesToBackend}
              className="cm-btn-outline"
              style={{
                width: '100%',
                borderColor: prefsSaved ? '#059669' : undefined,
                color: prefsSaved ? '#059669' : undefined,
              }}
            >
              <Sparkles size={16} />
              {prefsSaved ? 'PREFERENCES SAVED!' : 'SAVE PREFERENCES ONLY'}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}

export default RoomLobby;