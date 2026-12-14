import LogoMark from './LogoMark';
import { useState, useEffect, useCallback } from 'react';

import HomeMenu from './HomeMenu';
import RoomLobby from './RoomLobby';
import { fetchCurrentSession, fetchUserRooms, logoutUser } from './api';
import { FEATURED_SPOTS, clearAllCookiesAndSession } from './shared/appData';
import TopNav from './shared/TopNav';
import BottomNav from './shared/BottomNav';
import WelcomeView from './auth/WelcomeView';
import LoginView from './auth/LoginView';
import RegisterView from './auth/RegisterView';
import ExploreView from './pages/ExploreView';
import LobbiesView from './pages/LobbiesView';
import HistoryView from './pages/HistoryView';
import InfoPagesView from './pages/InfoPagesView';
import AiFinderView from './pages/AiFinderView';

const RESTORABLE_PAGES = new Set([
  'home',
  'explore',
  'aiFinder',
  'lobbies',
  'history',
  'about',
  'services',
  'settings',
  'terms',
]);

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [page, setPage] = useState('welcome');
  const [prevPage, setPrevPage] = useState('welcome');

  const [activeRoom, setActiveRoom] = useState(null);
  const [restoringSession, setRestoringSession] = useState(true);
  const [sessionNotice, setSessionNotice] = useState('');
  const [roomError, setRoomError] = useState('');
  const [myRooms, setMyRooms] = useState([]);
  const [selectedSpot, setSelectedSpot] = useState(FEATURED_SPOTS[0]);
  const [notifyFeedback, setNotifyFeedback] = useState('');
  const [historyItems, setHistoryItems] = useState(() => {
    try {
      const saved = localStorage.getItem('cravematch_history');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      try {
        const user = await fetchCurrentSession();
        if (!active || !user) return;

        const savedPage = localStorage.getItem('cravematch_active_page');
        setCurrentUser(user);
        setPage(RESTORABLE_PAGES.has(savedPage) ? savedPage : 'home');
        setPrevPage('home');
        setActiveRoom(localStorage.getItem('cravematch_active_room') || null);
      } catch (error) {
        console.error('Could not restore the login session:', error);
        if (active) {
          setSessionNotice('Could not check your saved login. Check that the backend is running, then refresh.');
        }
      } finally {
        if (active) setRestoringSession(false);
      }
    };

    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!currentUser) return;

    try {
      localStorage.setItem('cravematch_active_page', page);
      if (activeRoom) {
        localStorage.setItem('cravematch_active_room', activeRoom);
      } else {
        localStorage.removeItem('cravematch_active_room');
      }
    } catch (error) {
      console.error('Could not save the current screen:', error);
    }
  }, [currentUser, page, activeRoom]);

  const navigateTo = (nextPage) => {
    setRoomError('');
    setPrevPage(page);
    setPage(nextPage);
    if (nextPage !== 'room') setActiveRoom(null);
  };

  const loadUserRooms = useCallback(async () => {
    if (!currentUser) return;
    try {
      const rooms = await fetchUserRooms(currentUser);
      setMyRooms(rooms);
    } catch {
      setMyRooms([]);
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) loadUserRooms();
  }, [currentUser, page, activeRoom, loadUserRooms]);

  const handleAuthSuccess = (user) => {
    setSessionNotice('');
    setCurrentUser(user);
    setPage('home');
  };

  const handleLogout = async () => {
    let logoutNotice = '';
    try {
      await logoutUser();
    } catch (error) {
      console.error('Could not end the login session:', error);
      logoutNotice = 'Could not contact the backend to end your session. Refresh may sign you in again.';
    }

    try {
      localStorage.removeItem('cravematch_active_page');
      localStorage.removeItem('cravematch_active_room');
    } catch (error) {
      console.error('Could not clear the saved screen:', error);
      logoutNotice = 'Could not clear the saved screen from this browser.';
    }

    clearAllCookiesAndSession();
    setCurrentUser(null);
    setActiveRoom(null);
    setMyRooms([]);
    setRoomError('');
    setSessionNotice(logoutNotice);
    setPage('welcome');
  };

  const handleSaveHistory = (entry) => {
    setHistoryItems((prev) => {
      const filtered = prev.filter(
        (item) => !(item.lobbyCode === entry.lobbyCode && item.restaurantName === entry.restaurantName)
      );
      const updated = [entry, ...filtered];
      localStorage.setItem('cravematch_history', JSON.stringify(updated));
      return updated;
    });
  };

  const handleToggleNotification = (index) => {
    setHistoryItems((prev) => {
      const updated = prev.map((item, idx) =>
        idx === index ? { ...item, reminderSet: !item.reminderSet } : item
      );
      localStorage.setItem('cravematch_history', JSON.stringify(updated));
      return updated;
    });
    setNotifyFeedback('Dining reminder updated!');
    setTimeout(() => setNotifyFeedback(''), 2500);
  };

  const handleCreateSession = async () => {
    setRoomError('');
    try {
      const response = await fetch('http://localhost:5000/api/rooms/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          host: currentUser.name || 'Host',
          email: currentUser.email || '',
        }),
      });
      const data = await response.json();
      if (response.ok && data.code) setActiveRoom(data.code);
      else setRoomError(data.message || 'Server replied without a room code.');
    } catch {
      setRoomError('Cannot reach the server. Make sure node server.js is running.');
    }
  };

  const handleJoinSession = async (code) => {
    setRoomError('');
    const cleanedCode = code.trim().toUpperCase();
    if (!cleanedCode) return;
    try {
      const response = await fetch(`http://localhost:5000/api/rooms/${cleanedCode}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: currentUser.name, email: currentUser.email }),
      });
      const data = await response.json();
      if (response.ok && data.code) setActiveRoom(data.code);
      else setRoomError(data.message || 'Room not found.');
    } catch {
      setRoomError('Cannot reach the server. Make sure node server.js is running.');
    }
  };

  if (restoringSession) {
    return (
      <main className="page-container" aria-live="polite">
        Restoring your session...
      </main>
    );
  }

  // Active Room Lobby
  if (currentUser && activeRoom) {
    return (
      <div className="app-shell">
        <TopNav currentUser={currentUser} page={page} onNavigate={navigateTo} />
        <RoomLobby
          roomCode={activeRoom}
          currentUser={currentUser}
          onLeaveRoom={() => {
            setActiveRoom(null);
            setPage('home');
          }}
          onNavigate={navigateTo}
          onSaveHistory={handleSaveHistory}
        />
        <BottomNav currentUser={currentUser} onLogout={handleLogout} />
      </div>
    );
  }

  // Logged-In Views
  if (currentUser) {
    const hostedLobbies = myRooms.filter(
      (r) =>
        r.host?.toLowerCase() === currentUser.name?.toLowerCase() ||
        r.members?.some((m) => m.isHost && m.email?.toLowerCase() === currentUser.email?.toLowerCase())
    );
    const joinedLobbies = myRooms.filter((r) => !hostedLobbies.some((h) => h.code === r.code));

    return (
      <div className="app-shell">
        <TopNav currentUser={currentUser} page={page} onNavigate={navigateTo} />

        {roomError && (
          <div style={{ maxWidth: '1120px', width: '100%', margin: '1rem auto 0', padding: '0 1.5rem' }}>
            <div className="error-banner">{roomError}</div>
          </div>
        )}

        {page === 'home' && (
          <HomeMenu
            user={currentUser}
            featuredSpots={FEATURED_SPOTS}
            onCreateSession={handleCreateSession}
            onJoinSession={handleJoinSession}
            onOpenExplore={(spot) => {
              if (spot) setSelectedSpot(spot);
              navigateTo('explore');
            }}
            onOpenLobbies={() => navigateTo('lobbies')}
          />
        )}

        {page === 'explore' && (
          <ExploreView
            selectedSpot={selectedSpot}
            onSelectSpot={setSelectedSpot}
            onStartLobby={handleCreateSession}
          />
        )}

        {page === 'aiFinder' && <AiFinderView />}

        {page === 'lobbies' && (
          <LobbiesView
            hostedLobbies={hostedLobbies}
            joinedLobbies={joinedLobbies}
            onBack={() => navigateTo('home')}
            onRejoin={handleJoinSession}
          />
        )}

        {page === 'history' && (
          <HistoryView
            historyItems={historyItems}
            notifyFeedback={notifyFeedback}
            onToggleNotification={handleToggleNotification}
            onCreateSession={handleCreateSession}
          />
        )}

        {(page === 'about' || page === 'services' || page === 'settings' || page === 'terms') && (
          <InfoPagesView
            page={page}
            currentUser={currentUser}
            onBack={() => navigateTo('home')}
          />
        )}

        <BottomNav currentUser={currentUser} onLogout={handleLogout} />
      </div>
    );
  }

  // Public Views
  return (
    <div className="app-shell">
      <TopNav currentUser={null} page={page} onNavigate={navigateTo} />

      {sessionNotice && (
        <div className="error-banner" role="alert">
          {sessionNotice}
        </div>
      )}

      {page === 'welcome' && <WelcomeView onNavigate={navigateTo} />}
      {page === 'login' && (
        <LoginView onBack={() => navigateTo('welcome')} onLoginSuccess={handleAuthSuccess} />
      )}
      {page === 'register' && (
        <RegisterView onBack={() => navigateTo('welcome')} onRegisterSuccess={handleAuthSuccess} />
      )}
      {(page === 'about' || page === 'services' || page === 'settings' || page === 'terms') && (
        <InfoPagesView
          page={page}
          currentUser={null}
          onBack={() => navigateTo(prevPage || 'welcome')}
        />
      )}
    </div>
  );
}

export default App;