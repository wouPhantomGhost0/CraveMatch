const API_URL = 'http://localhost:5000/api';

export async function loginUser(email, password) {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Login failed');
  }
  return data;
}

export async function signupUser(name, email, password) {
  const response = await fetch(`${API_URL}/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Sign up failed');
  }
  return data;
}

export async function fetchUserRooms(user) {
  if (!user) return [];
  const params = new URLSearchParams({
    name: user.name || '',
    email: user.email || '',
  });

  const response = await fetch(`${API_URL}/my-rooms?${params.toString()}`);
  const data = await response.json();
  return Array.isArray(data) ? data : [];
}

export async function fetchRestaurants(radiusKm = 10, query = '') {
  const params = new URLSearchParams({
    radiusKm: String(radiusKm),
    q: query,
  });
  const response = await fetch(`${API_URL}/restaurants?${params.toString()}`);
  if (!response.ok) {
    throw new Error('Could not load restaurants');
  }
  return response.json();
}

export async function updateRoomSettings(roomCode, settings) {
  const response = await fetch(`${API_URL}/rooms/${roomCode}/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Could not update room settings');
  }
  return data;
}

export async function submitSpotVote(roomCode, restaurantId, choice) {
  const response = await fetch(`${API_URL}/rooms/${roomCode}/vote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ restaurantId, choice }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Could not record vote');
  }
  return data;
}

export async function computeRoomMatch(roomCode, clientVotes = {}) {
  const response = await fetch(`${API_URL}/rooms/${roomCode}/match`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clientVotes }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Could not compute matches');
  }
  return data;
}