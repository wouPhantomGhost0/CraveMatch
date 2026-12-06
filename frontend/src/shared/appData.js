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
export const LOCATION_OPTIONS = [
  'All Locations',
  'Digos City',
  'Davao City',
  'Santa Cruz',
  'Bansalan',
];

export const FEATURED_SPOTS = [
  {
    id: 'the-nook-digos',
    name: 'The Nook, Digos City',
    tag: 'FEATURED',
    cuisine: 'Cafe & Comfort Food',
    city: 'Digos City',
    location: 'Quezon Avenue, Digos City',
    distance: '1.8 km away',
    rating: 4.6,
    minBudget: 150,
    priceRange: '₱150 – ₱350',
    menuItems: ['rice bowls', 'pasta', 'milk tea', 'fruit tea', 'wings', 'coffee', 'cafe'],
    allergensAndIngredients: ['dairy', 'gluten', 'chicken', 'eggs'],
    about:
      'Cozy wooden-interior cafe and comfort kitchen ideal for small group hangouts, iced coffee runs, and rice bowls.',
    highlightTip: 'Best Seller: Creamy Chicken Pesto Pasta & Brown Sugar Iced Latte.',
    image:
      'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'american-backyard-digos',
    name: 'The American Backyard, Digos City',
    tag: 'FEATURED',
    cuisine: 'American Grill & Burgers',
    city: 'Digos City',
    location: 'Rizal Avenue, Digos City',
    distance: '1.1 km away',
    rating: 4.7,
    minBudget: 250,
    priceRange: '₱250 – ₱480',
    menuItems: ['burgers', 'ribs', 'fries', 'milkshake', 'iced tea', 'american', 'grill'],
    allergensAndIngredients: ['dairy', 'gluten', 'pork'],
    about:
      'Wood-accented grill house known for smoky baby back ribs, handcrafted burgers, and shareable loaded fries.',
    highlightTip: 'Group Favorite: Hickory Ribs Platter + Double Bacon Cheeseburger.',
    image:
      'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'kanto-ramen-digos',
    name: 'Kanto Ramen & Gyoza House',
    tag: 'POPULAR',
    cuisine: 'Japanese & Ramen',
    city: 'Digos City',
    location: 'Luna Street, Digos City',
    distance: '1.5 km away',
    rating: 4.5,
    minBudget: 180,
    priceRange: '₱180 – ₱380',
    menuItems: ['ramen', 'gyoza', 'noodles', 'iced tea', 'japanese'],
    allergensAndIngredients: ['pork', 'soy', 'gluten', 'eggs'],
    about:
      'Budget-friendly Japanese ramen bowls, pan-seared gyoza, and refreshing house iced tea.',
    highlightTip: 'Must Try: Spicy Miso Ramen with crispy 5-piece pan-fried gyoza.',
    image:
      'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'mcdo-digos',
    name: "McDonald's, Digos City Branch",
    tag: 'POPULAR',
    cuisine: 'Fast Food',
    city: 'Digos City',
    location: 'Rizal Avenue, Digos City',
    distance: '1.2 km away',
    rating: 4.3,
    minBudget: 99,
    priceRange: '₱99 – ₱250',
    menuItems: ['fried chicken', 'burgers', 'fries', 'iced coffee', 'sundae', 'rice meals'],
    allergensAndIngredients: ['gluten', 'dairy', 'soy', 'chicken', 'beef'],
    about:
      'Fast-food classics, group chicken bundles, and quick service right in the heart of Digos City.',
    highlightTip: 'Budget Pick: 6-pc Chicken McShare Box for barkada study sessions.',
    image:
      'https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=900&q=80',
  },
];

// Editorial Mini-Articles / Guides for the Home "TRENDING" Showcase
export const TRENDING_GUIDES = [
  {
    id: 'guide-weekend-barkada',
    badge: 'FOOD GUIDE',
    title: 'WHERE TO EAT WITH THE BARKADA UNDER ₱250',
    subtitle: '4-min read · Digos & Davao del Sur Picks',
    summary:
      'Stuck in the "ikaw bahala" loop? Here is our curated cheat sheet of budget-friendly cafes, ramen houses, and group platters across Davao del Sur that keep everyone happy.',
    image:
      'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80',
    sections: [
      {
        heading: '1. Cozy Coffee & Study Hangouts (₱120 – ₱220)',
        body: 'Spots like The Nook on Quezon Avenue give you Wi-Fi-friendly tables, iced espresso drinks, and shareable pasta plates without breaking a student budget.',
      },
      {
        heading: '2. Quick Craving Fixes Under ₱200',
        body: 'When half the group wants noodles and the other half wants rice meals, local ramen marts and Filipino bakeshops along Rizal & Mabini Street deliver fast, filling bowls.',
      },
      {
        heading: '3. Handling Group Allergies Without Drama',
        body: 'Before voting in a CraveMatch Lobby, make sure everyone logs seafood, pork, or dairy restrictions so non-compliant restaurants are automatically filtered out.',
      },
    ],
    recommendedFilter: {
      location: 'Digos City',
      maxBudget: '250',
    },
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
  if (location && location !== 'All Locations') {
    const matchesCity =
      spot.city?.toLowerCase().includes(location.toLowerCase()) ||
      spot.location?.toLowerCase().includes(location.toLowerCase());
    if (!matchesCity) return { matches: false, reason: 'Outside selected location' };
  }

  const budgetNum = Number(maxBudget);
  const effectivePrice = Number(spot.minBudget ?? spot.avgPrice ?? 0);
  if (budgetNum > 0 && effectivePrice > budgetNum) {
    return { matches: false, reason: `Above ₱${budgetNum} budget` };
  }

  const avoidList = String(limitations || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  if (avoidList.length > 0) {
    const spotContent = [
      spot.name,
      spot.cuisine,
      spot.about,
      ...(spot.menuItems || spot.menuTags || []),
      ...(spot.allergensAndIngredients || spot.contains || []),
    ]
      .join(' ')
      .toLowerCase();

    const blockedItem = avoidList.find((avoid) => spotContent.includes(avoid));
    if (blockedItem) {
      return { matches: false, reason: `Contains avoided item: ${blockedItem}` };
    }
  }

  const wantList = String(wantsToTry || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  let matchedWants = [];
  if (wantList.length > 0) {
    const spotMenu = [
      spot.name,
      spot.cuisine,
      spot.about,
      ...(spot.menuItems || spot.menuTags || []),
    ]
      .join(' ')
      .toLowerCase();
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