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



export async function fetchRoomRestaurants(code, radiusKm) {
  const query = radiusKm ? `?radiusKm=${encodeURIComponent(radiusKm)}` : '';
  const response = await fetch(`${API_URL}/rooms/${code}/restaurants${query}`);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to load restaurants');
  }
  return data;
}

export async function submitRoomVote(code, {name, email, restaurantId, liked = true}) {
  const response = await fetch(`${API_URL}/rooms/${code}/vote`, {
    method: 'POST',
    headers: {'Content-Type' : 'application/json'},
    body: JSON.stringify({name, email, restaurantId, liked}),
  });
  const data = await response.json();
  if(!response.ok){
    throw new Error(data.message || 'Failed to save vote');
  }
  return data;
}

export async function generateRecommendations(code, radiusKm) {
  const response = await fetch(`${API_URL}/rooms/${code}/recommend`, {
    method: 'POST',
    headers: {'Content-Type' : 'application/json'},
    body: JSON.stringify(radiusKm ? {radiusKm} : {}),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Failed to generate recommendations');
  }
  return data;
}