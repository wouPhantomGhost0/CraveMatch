const API_BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL.replace(/\/$/, '')}/api`
  : 'http://localhost:5000/api';

async function parseJsonSafe(response) {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(
      `Backend returned an invalid response (HTTP ${response.status}). Restart node server.js on port 5000.`
    );
  }
}

// ==================== AUTH & GMAIL OTP ====================
export async function loginUser(email, password) {
  const response = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) throw new Error(data.message || 'Invalid email or password.');
  return data;
}

export async function fetchCurrentSession() {
  const response = await fetch(`${API_BASE}/auth/session`, {
    credentials: 'include',
  });
  if (response.status === 401) return null;
  const data = await parseJsonSafe(response);
  if (!response.ok) throw new Error(data.message || 'Could not restore the login session.');
  return data;
}

export async function logoutUser() {
  const response = await fetch(`${API_BASE}/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) throw new Error(data.message || 'Could not end the login session.');
  return data;
}

export async function sendGmailCode(name, email) {
  const response = await fetch(`${API_BASE}/auth/send-gmail-code`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email }),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) throw new Error(data.message || 'Could not send Gmail verification code.');
  return data;
}

export async function signupUser(name, email, password, verificationCode) {
  const response = await fetch(`${API_BASE}/auth/signup`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password, verificationCode }),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) throw new Error(data.message || 'Could not create account.');
  return data;
}

// ==================== ROOMS & RESTAURANTS ====================
export async function fetchUserRooms(user) {
  const params = new URLSearchParams();
  if (user?.email) params.set('email', user.email);
  if (user?.name) params.set('name', user.name);
  const response = await fetch(`${API_BASE}/my-rooms?${params.toString()}`);
  const data = await parseJsonSafe(response);
  if (!response.ok) return [];
  return Array.isArray(data) ? data : [];
}

export async function createRoom(payload) {
  const response = await fetch(`${API_BASE}/rooms/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) throw new Error(data.message || 'Could not create room.');
  return data;
}

export async function fetchRestaurants(params = {}) {
  const query = new URLSearchParams(params).toString();
  const response = await fetch(`${API_BASE}/restaurants${query ? `?${query}` : ''}`);
  const data = await parseJsonSafe(response);
  if (!response.ok) throw new Error(data.message || 'Could not load restaurants.');
  return data;
}

export async function searchAiFinder(message, previousPreferences = {}) {
  const response = await fetch(`${API_BASE}/ai-finder/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, previousPreferences }),
  });

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(data.message || 'Could not search restaurants.');
  }

  return data;
}

export async function fetchRoom(code) {
  const response = await fetch(`${API_BASE}/rooms/${encodeURIComponent(code)}`);
  const data = await parseJsonSafe(response);
  if (!response.ok) throw new Error(data.message || 'Room not found.');
  return data;
}

export async function joinRoom(code, payload) {
  const response = await fetch(`${API_BASE}/rooms/${encodeURIComponent(code)}/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) throw new Error(data.message || 'Could not join room.');
  return data;
}

export async function updateRoomSettings(code, settings) {
  const response = await fetch(`${API_BASE}/rooms/${encodeURIComponent(code)}/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) throw new Error(data.message || 'Could not update room settings.');
  return data;
}

export async function updateMemberPreferences(code, preferences) {
  const response = await fetch(`${API_BASE}/rooms/${encodeURIComponent(code)}/preferences`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(preferences),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) throw new Error(data.message || 'Could not save preferences.');
  return data;
}

export async function updateMemberReadiness(code, user, ready) {
  const response = await fetch(`${API_BASE}/rooms/${encodeURIComponent(code)}/ready`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: user?.name, email: user?.email, ready }),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) throw new Error(data.message || 'Could not update readiness.');
  return data;
}

export async function startRoomVoting(code, user, spotIds, override = false) {
  const response = await fetch(`${API_BASE}/rooms/${encodeURIComponent(code)}/voting/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: user?.name,
      email: user?.email,
      spotIds,
      override,
    }),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) throw new Error(data.message || 'Could not start voting.');
  return data;
}

export async function submitSpotVote(code, restaurantId, choice, user) {
  const response = await fetch(`${API_BASE}/rooms/${encodeURIComponent(code)}/vote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      restaurantId,
      choice,
      name: user?.name,
      email: user?.email,
    }),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) throw new Error(data.message || 'Could not record vote.');
  return data;
}

export async function completeRoomVote(code, user) {
  const response = await fetch(`${API_BASE}/rooms/${encodeURIComponent(code)}/vote/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: user?.name, email: user?.email }),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) throw new Error(data.message || 'Could not submit votes.');
  return data;
}

export const submitRoomVote = submitSpotVote;

export async function computeRoomMatch(code, clientVotes = {}) {
  const response = await fetch(`${API_BASE}/rooms/${encodeURIComponent(code)}/match`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clientVotes }),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) throw new Error(data.message || 'Could not compute matches.');
  return data;
}

export async function leaveRoom(code, user) {
  const response = await fetch(`${API_BASE}/rooms/${encodeURIComponent(code)}/leave`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: user?.name, email: user?.email }),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) throw new Error(data.message || 'Could not leave room.');
  return data;
}

// ==================== FEATURED BLOG POSTS & ADMIN TOOLS ====================
export async function fetchBlogPosts() {
  const response = await fetch(`${API_BASE}/posts`);
  const data = await parseJsonSafe(response);
  if (!response.ok) return [];
  return Array.isArray(data) ? data : [];
}

export async function createBlogPost(payload) {
  const response = await fetch(`${API_BASE}/posts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) throw new Error(data.message || 'Could not publish blog post.');
  return data;
}

export async function updateBlogPost(id, payload) {
  const response = await fetch(`${API_BASE}/posts/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) throw new Error(data.message || 'Could not update blog post.');
  return data;
}

export async function deleteBlogPost(id, authorEmail) {
  const response = await fetch(
    `${API_BASE}/posts/${encodeURIComponent(id)}?email=${encodeURIComponent(authorEmail || '')}`,
    { method: 'DELETE' }
  );
  const data = await parseJsonSafe(response);
  if (!response.ok) throw new Error(data.message || 'Could not delete blog post.');
  return data;
}

export async function updateRestaurantGooglePhoto(payload) {
  const response = await fetch(`${API_BASE}/admin/restaurant-photo`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) throw new Error(data.message || 'Could not save Google Maps photo.');
  return data;
}

export async function createStaffAccount(payload) {
  const response = await fetch(`${API_BASE}/admin/accounts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) throw new Error(data.message || 'Could not create account.');
  return data;
}