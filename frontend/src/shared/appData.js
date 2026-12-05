export const isStrictGmail = (email) => {
  const cleaned = String(email || '').trim().toLowerCase();
  if (!cleaned.endsWith('@gmail.com')) return false;
  const local = cleaned.slice(0, -10);
  if (local.length < 6 || local.length > 30) return false;
  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;
  return /^[a-z0-9.]+$/.test(local);
};

export const generateStrongPassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
  return Array.from({ length: 12 }, () =>
    chars[Math.floor(Math.random() * chars.length)]
  ).join('');
};

export const clearAllCookiesAndSession = () => {
  try {
    sessionStorage.clear();
    localStorage.removeItem('cravematch_user');
    localStorage.removeItem('cravematch_token');
    document.cookie.split(';').forEach((cookie) => {
      const eqPos = cookie.indexOf('=');
      const cookieName = eqPos > -1 ? cookie.slice(0, eqPos).trim() : cookie.trim();
      if (cookieName) {
        document.cookie = `${cookieName}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
      }
    });
  } catch {
    // Ignore storage access errors in restricted browser contexts
  }
};

// 4 Deciding Factors Presets (Location, Budget, Wants to Try, Limitations/Avoids)
export const LOCATION_OPTIONS = ['All Locations', 'Digos City', 'Davao City'];

export const FEATURED_SPOTS = [
  {
    id: 'mcdo-digos',
    name: "McDonald's, Digos City Branch",
    tag: 'FEATURED',
    city: 'Digos City',
    location: 'Rizal Avenue, Digos City',
    distance: '1.2 km away',
    minBudget: 150,
    priceRange: '₱150 – ₱350',
    menuItems: ['fried chicken', 'burgers', 'fries', 'iced coffee', 'sundae', 'rice meals'],
    allergensAndIngredients: ['gluten', 'dairy', 'soy', 'chicken', 'beef'],
    about: 'Fast-food classics, group chicken bundles, and quick service right in the heart of Digos City.',
    image:
      'https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'the-nook-digos',
    name: 'The Nook, Digos City',
    tag: 'FEATURED',
    city: 'Digos City',
    location: 'Quezon Avenue, Digos City',
    distance: '1.8 km away',
    minBudget: 220,
    priceRange: '₱220 – ₱450',
    menuItems: ['rice bowls', 'pasta', 'milk tea', 'fruit tea', 'wings', 'coffee'],
    allergensAndIngredients: ['dairy', 'gluten', 'chicken', 'eggs'],
    about: 'Cozy wooden-interior cafe and comfort kitchen ideal for small group hangouts and rice bowls.',
    image:
      'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'kanto-ramen-digos',
    name: 'Kanto Ramen & Gyoza House',
    tag: 'POPULAR',
    city: 'Digos City',
    location: 'Roxas Extension, Digos City',
    distance: '1.5 km away',
    minBudget: 100,
    priceRange: '₱100 – ₱280',
    menuItems: ['ramen', 'gyoza', 'noodles', 'iced tea', 'japanese'],
    allergensAndIngredients: ['pork', 'soy', 'gluten', 'eggs'],
    about: 'Budget-friendly Japanese ramen bowls, pan-seared gyoza, and refreshing house iced tea.',
    image:
      'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'promos-cravematch',
    name: 'PROMO & DISCOUNTS BY CRAVEMATCH',
    tag: 'TRENDING',
    city: 'Davao City',
    location: 'Digos City & Davao City Partner Spots',
    distance: 'Citywide',
    minBudget: 150,
    priceRange: 'Up to 25% OFF',
    menuItems: ['pizza', 'barkada platter', 'milkshake', 'grilled meat', 'seafood'],
    allergensAndIngredients: ['shrimp', 'seafood', 'dairy', 'gluten'],
    about: 'Exclusive group dining vouchers and barkada platter deals unlocked when your lobby matches.',
    image:
      'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80',
  },
];

/**
 * Evaluates a restaurant against the 4 Deciding Factors:
 * 1. Location
 * 2. Budget
 * 3. Food & drinks the member WANTS to try
 * 4. Food & drinks the member DOES NOT want to try (limitations)
 */
export const evaluateFourFactors = (spot, { location, maxBudget, wantsToTry, limitations }) => {
  // Factor 1: Location check
  if (location && location !== 'All Locations') {
    const matchesCity =
      spot.city?.toLowerCase().includes(location.toLowerCase()) ||
      spot.location?.toLowerCase().includes(location.toLowerCase());
    if (!matchesCity) return { matches: false, reason: 'Outside selected location' };
  }

  // Factor 2: Budget check
  const budgetNum = Number(maxBudget);
  if (budgetNum > 0 && spot.minBudget > budgetNum) {
    return { matches: false, reason: `Above ₱${budgetNum} budget` };
  }

  // Factor 4: Limitations / Avoids check (strict exclusion)
  const avoidList = String(limitations || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  if (avoidList.length > 0) {
    const spotContent = [
      spot.name,
      spot.about,
      ...(spot.menuItems || []),
      ...(spot.allergensAndIngredients || []),
    ]
      .join(' ')
      .toLowerCase();

    const blockedItem = avoidList.find((avoid) => spotContent.includes(avoid));
    if (blockedItem) {
      return { matches: false, reason: `Contains avoided item: ${blockedItem}` };
    }
  }

  // Factor 3: Foods & drinks member WANTS to try
  const wantList = String(wantsToTry || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  let matchedWants = [];
  if (wantList.length > 0) {
    const spotMenu = [spot.name, spot.about, ...(spot.menuItems || [])].join(' ').toLowerCase();
    matchedWants = wantList.filter((want) => spotMenu.includes(want));
    if (matchedWants.length === 0) {
      return { matches: false, reason: 'Does not serve requested food/drink' };
    }
  }

  return {
    matches: true,
    matchedWants,
  };
};