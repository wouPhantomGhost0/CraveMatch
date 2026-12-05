// backend/mapsService.js

const FALLBACK_DAVAO_DEL_SUR = [
  {
    id: 1,
    name: 'Mixed Temptation Chinese Restaurant, Davao City',
    shortName: 'Mixed Temptation Chinese Restaurant',
    cuisine: 'Chinese & Dimsum',
    avgPrice: 320,
    priceRange: '₱280 – ₱550',
    rating: 4.7,
    distanceKm: 3.4,
    location: 'Roxas Ave / Downtown, Davao City',
    menuTags: ['dimsum', 'siomai', 'noodles', 'fried rice', 'tea', 'chinese'],
    contains: ['shellfish', 'gluten', 'peanuts'],
    about: 'Authentic Cantonese dishes, dimsum baskets, and family-style platters great for group sharing.',
    image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 2,
    name: 'The American Backyard, Digos City',
    shortName: 'The American Backyard',
    cuisine: 'American Grill & Burgers',
    avgPrice: 300,
    priceRange: '₱250 – ₱480',
    rating: 4.6,
    distanceKm: 1.1,
    location: 'Rizal Avenue, Digos City',
    menuTags: ['burgers', 'ribs', 'fries', 'milkshake', 'iced tea', 'american'],
    contains: ['dairy', 'gluten', 'pork'],
    about: 'Wood-accented grill house known for smoky ribs, handcrafted burgers, and loaded fries.',
    image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 3,
    name: 'Baybayin',
    shortName: 'Baybayin',
    cuisine: 'Modern Filipino',
    avgPrice: 260,
    priceRange: '₱220 – ₱420',
    rating: 4.5,
    distanceKm: 2.3,
    location: 'Coastal Road / Digos City',
    menuTags: ['filipino', 'sinigang', 'rice meals', 'halo-halo', 'calamansi juice'],
    contains: ['shellfish'],
    about: 'Homegrown Filipino comfort dishes and local rice meals in a relaxed, breezy setting.',
    image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 4,
    name: 'The Nook, Digos City',
    shortName: 'The Nook, Digos City',
    cuisine: 'Cafe & Comfort Food',
    avgPrice: 150,
    priceRange: '₱95 – ₱290',
    rating: 4.4,
    distanceKm: 1.8,
    location: 'Quezon Avenue, Digos City',
    menuTags: ['coffee', 'iced coffee', 'milktea', 'pasta', 'fries', 'pastries', 'cafe'],
    contains: ['dairy', 'gluten', 'eggs'],
    about: 'Cozy neighborhood cafe serving pasta, rice bowls, iced coffee, and shareable snacks.',
    image: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 5,
    name: "McDonald's, Digos City Branch",
    shortName: "McDonald's, Digos City",
    cuisine: 'Fast Food',
    avgPrice: 99,
    priceRange: '₱85 – ₱250',
    rating: 4.3,
    distanceKm: 1.2,
    location: 'Rizal Avenue, Digos City',
    menuTags: ['chicken', 'burgers', 'fries', 'mcflurry', 'coffee', 'fast food'],
    contains: ['gluten', 'dairy'],
    about: 'Quick, budget-friendly chicken meals, burgers, and group bundles right in town.',
    image: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 6,
    name: 'Davao Bayfront Seafood & Grill',
    shortName: 'Davao Bayfront Grill',
    cuisine: 'Seafood & BBQ',
    avgPrice: 360,
    priceRange: '₱300 – ₱600',
    rating: 4.6,
    distanceKm: 4.6,
    location: 'Times Beach, Davao City',
    menuTags: ['seafood', 'grilled tuna', 'bbq', 'kinilaw', 'buko juice'],
    contains: ['shellfish'],
    about: 'Fresh grilled tuna panga, kinilaw, and seaside tables for big group dinners.',
    image: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 7,
    name: 'Kanto Ramen & Gyoza House',
    shortName: 'Kanto Ramen House',
    cuisine: 'Japanese',
    avgPrice: 220,
    priceRange: '₱180 – ₱380',
    rating: 4.4,
    distanceKm: 1.5,
    location: 'Luna Street, Digos City',
    menuTags: ['ramen', 'gyoza', 'japanese', 'noodles', 'matcha', 'iced tea'],
    contains: ['pork', 'gluten', 'eggs'],
    about: 'Rich tonkotsu and miso bowls with crispy pan-fried gyoza.',
    image: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 8,
    name: 'Bricklane Woodfired Pizza & Pasta',
    shortName: 'Bricklane Woodfired Pizza',
    cuisine: 'Italian',
    avgPrice: 310,
    priceRange: '₱260 – ₱500',
    rating: 4.5,
    distanceKm: 3.9,
    location: 'Obrero, Davao City',
    menuTags: ['pizza', 'pasta', 'italian', 'lemonade', 'garlic bread'],
    contains: ['dairy', 'gluten'],
    about: '14-inch hand-tossed pizzas and creamy baked pastas made for splitting with friends.',
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 9,
    name: 'Greenleaf Garden Bistro',
    shortName: 'Greenleaf Garden Bistro',
    cuisine: 'Healthy & Salads',
    avgPrice: 190,
    priceRange: '₱150 – ₱320',
    rating: 4.2,
    distanceKm: 2.0,
    location: 'Tres de Mayo, Digos City',
    menuTags: ['salad', 'wraps', 'chicken', 'smoothies', 'healthy', 'rice bowls'],
    contains: ['peanuts'],
    about: 'Fresh grain bowls, grilled chicken wraps, and allergen-conscious plates.',
    image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 10,
    name: 'Seoul Kitchen Samgyup & Bibimbap',
    shortName: 'Seoul Kitchen',
    cuisine: 'Korean',
    avgPrice: 340,
    priceRange: '₱299 – ₱549',
    rating: 4.5,
    distanceKm: 4.1,
    location: 'Torres Street, Davao City',
    menuTags: ['korean', 'samgyup', 'bibimbap', 'pork', 'spicy', 'iced tea'],
    contains: ['pork', 'gluten', 'spicy'],
    about: 'Unlimited Korean BBQ sets, sizzling bibimbap, and customizable side dishes.',
    image: 'https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 11,
    name: 'Dencia’s Restaurant, Davao City',
    shortName: 'Dencia’s Restaurant',
    cuisine: 'Filipino & Chinese',
    avgPrice: 210,
    priceRange: '₱150 – ₱350',
    rating: 4.6,
    distanceKm: 3.5,
    location: 'General Luna Street, Davao City',
    menuTags: ['tokwa’t baboy', 'arroz caldo', 'siopao', 'pancit', 'filipino', 'chinese'],
    contains: ['pork', 'gluten'],
    about: 'Classic Davao heritage eatery famous for tokwa’t baboy, lugaw, and hearty pancit.',
    image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 12,
    name: 'Huckleberry Southern Kitchen, Davao City',
    shortName: 'Huckleberry Southern Kitchen',
    cuisine: 'Southern & Comfort Food',
    avgPrice: 380,
    priceRange: '₱300 – ₱600',
    rating: 4.7,
    distanceKm: 3.8,
    location: 'Obrero, Davao City',
    menuTags: ['chicken', 'ribs', 'burgers', 'coffee', 'comfort food'],
    contains: ['dairy', 'gluten'],
    about: 'Heritage house restaurant serving buttermilk fried chicken and craft drinks in Obrero.',
    image: 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&w=900&q=80',
  },
];

const DIGOS_CENTER = { lat: 6.7497, lon: 125.3572 };

const CUISINE_IMAGES = {
  cafe: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=900&q=80',
  coffee: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=80',
  fast_food: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=900&q=80',
  burger: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=900&q=80',
  pizza: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80',
  japanese: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=900&q=80',
  ramen: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=900&q=80',
  korean: 'https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=900&q=80',
  chinese: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=900&q=80',
  seafood: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=900&q=80',
  chicken: 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&w=900&q=80',
  filipino: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80',
  default: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80',
};

let cachedDavaoDelSurSpots = null;
let cacheTimestamp = 0;
let inFlightFetch = null;
const CACHE_TTL_MS = 1000 * 60 * 30; // 30 minutes

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

function inferCityFromCoords(lat, lon) {
  if (lat >= 6.95) return 'Davao City';
  if (lat >= 6.82 && lat < 6.95) return 'Santa Cruz, Davao del Sur';
  if (lat >= 6.70 && lat < 6.82 && lon >= 125.30) return 'Digos City, Davao del Sur';
  if (lat >= 6.72 && lon < 125.30) return 'Bansalan / Matanao, Davao del Sur';
  if (lat >= 6.60 && lat < 6.70) return 'Hagonoy / Padada, Davao del Sur';
  if (lat < 6.60) return 'Sulop / Malalag, Davao del Sur';
  return 'Davao del Sur';
}

function enrichOsmElement(el, idx) {
  const tags = el.tags || {};
  const name = (tags.name || '').trim();
  if (!name) return null;

  const lat = el.lat ?? el.center?.lat ?? DIGOS_CENTER.lat;
  const lon = el.lon ?? el.center?.lon ?? DIGOS_CENTER.lon;
  const amenity = (tags.amenity || 'restaurant').toLowerCase();
  const rawCuisine = (tags.cuisine || '').toLowerCase();
  const lowerName = name.toLowerCase();

  let cuisineLabel = 'Local & Filipino Dining';
  let avgPrice = 220;
  let priceRange = '₱150 – ₱350';
  let image = CUISINE_IMAGES.default;
  const menuTags = [amenity];
  const contains = [];

  if (
    amenity === 'cafe' ||
    rawCuisine.includes('coffee') ||
    lowerName.includes('coffee') ||
    lowerName.includes('cafe') ||
    lowerName.includes('milktea')
  ) {
    cuisineLabel = 'Cafe & Drinks';
    avgPrice = 140;
    priceRange = '₱90 – ₱240';
    image = CUISINE_IMAGES.coffee;
    menuTags.push('coffee', 'iced coffee', 'milktea', 'pastries', 'cafe');
    contains.push('dairy');
  } else if (
    amenity === 'fast_food' ||
    rawCuisine.includes('burger') ||
    lowerName.includes('jollibee') ||
    lowerName.includes('mcdo') ||
    lowerName.includes('chowking') ||
    lowerName.includes('mang inasal')
  ) {
    cuisineLabel = 'Fast Food & Value Meals';
    avgPrice = 120;
    priceRange = '₱85 – ₱220';
    image = CUISINE_IMAGES.fast_food;
    menuTags.push('chicken', 'burgers', 'fries', 'rice meals', 'fast food');
    contains.push('gluten');
  } else if (rawCuisine.includes('pizza') || lowerName.includes('pizza')) {
    cuisineLabel = 'Pizza & Pasta';
    avgPrice = 280;
    priceRange = '₱220 – ₱450';
    image = CUISINE_IMAGES.pizza;
    menuTags.push('pizza', 'pasta', 'italian');
    contains.push('dairy', 'gluten');
  } else if (
    rawCuisine.includes('japanese') ||
    rawCuisine.includes('ramen') ||
    lowerName.includes('ramen')
  ) {
    cuisineLabel = 'Japanese & Ramen';
    avgPrice = 250;
    priceRange = '₱190 – ₱400';
    image = CUISINE_IMAGES.ramen;
    menuTags.push('ramen', 'japanese', 'noodles', 'gyoza');
    contains.push('gluten', 'eggs');
  } else if (
    rawCuisine.includes('korean') ||
    lowerName.includes('samgyup') ||
    lowerName.includes('korean')
  ) {
    cuisineLabel = 'Korean BBQ & Grill';
    avgPrice = 320;
    priceRange = '₱250 – ₱500';
    image = CUISINE_IMAGES.korean;
    menuTags.push('korean', 'samgyup', 'pork', 'spicy');
    contains.push('pork', 'spicy');
  } else if (
    rawCuisine.includes('chinese') ||
    lowerName.includes('dimsum') ||
    lowerName.includes('siomai')
  ) {
    cuisineLabel = 'Chinese & Dimsum';
    avgPrice = 240;
    priceRange = '₱150 – ₱420';
    image = CUISINE_IMAGES.chinese;
    menuTags.push('chinese', 'dimsum', 'siomai', 'noodles');
    contains.push('gluten');
  } else if (
    rawCuisine.includes('seafood') ||
    lowerName.includes('seafood') ||
    lowerName.includes('tuna') ||
    lowerName.includes('grill')
  ) {
    cuisineLabel = 'Seafood & Grill';
    avgPrice = 290;
    priceRange = '₱200 – ₱480';
    image = CUISINE_IMAGES.seafood;
    menuTags.push('seafood', 'grilled', 'bbq', 'filipino');
    contains.push('shellfish');
  } else {
    cuisineLabel = rawCuisine
      ? rawCuisine
          .split(';')[0]
          .replace(/_/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase())
      : 'Filipino & Comfort Food';
    image = CUISINE_IMAGES.filipino;
    menuTags.push('filipino', 'silog', 'rice meals', 'chicken');
  }

  if (rawCuisine) {
    rawCuisine.split(';').forEach((c) => menuTags.push(c.trim()));
  }

  const street = tags['addr:street'] || tags['addr:barangay'] || '';
  const city =
    tags['addr:city'] ||
    tags['addr:municipality'] ||
    inferCityFromCoords(lat, lon);
  const location = street ? `${street}, ${city}` : city;
  const distanceKm = haversineKm(DIGOS_CENTER.lat, DIGOS_CENTER.lon, lat, lon);

  return {
    id: el.id || 1000 + idx,
    name:
      location && !name.toLowerCase().includes(city.split(',')[0].toLowerCase())
        ? `${name}, ${city.split(',')[0]}`
        : name,
    shortName: name,
    cuisine: cuisineLabel,
    avgPrice,
    priceRange,
    rating: Number((4.2 + (idx % 7) * 0.1).toFixed(1)),
    distanceKm,
    location,
    menuTags: Array.from(new Set(menuTags)),
    contains,
    about: `${cuisineLabel} spot located in ${location}. Open for dine-in and group hangouts.`,
    image,
  };
}

async function fetchLiveDavaoDelSurRestaurants() {
  const now = Date.now();
  if (cachedDavaoDelSurSpots && now - cacheTimestamp < CACHE_TTL_MS) {
    return cachedDavaoDelSurSpots;
  }

  if (inFlightFetch) {
    return inFlightFetch;
  }

  inFlightFetch = (async () => {
    const viewbox = '125.10,7.35,125.70,6.35';
    const queries = [
      'restaurant Digos City Davao del Sur',
      'cafe Digos City Davao del Sur',
      'restaurant Davao City',
      'cafe Davao City',
      'restaurant Matina Davao City',
      'restaurant Lanang Davao City',
      'restaurant Santa Cruz Davao del Sur',
      'restaurant Bansalan Davao del Sur',
    ];

    const seenIds = new Set();
    const mapped = [];

    for (const q of queries) {
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=25&bounded=1&viewbox=${viewbox}&q=${encodeURIComponent(q)}`;
        const response = await fetch(url, {
          headers: {
            'User-Agent': 'CraveMatchApp/1.0 (student-project)',
            Accept: 'application/json',
          },
          signal: AbortSignal.timeout(12000),
        });

        if (!response.ok) continue;
        const results = await response.json();

        for (const item of results) {
          if (!item.name || seenIds.has(item.place_id)) continue;
          seenIds.add(item.place_id);

          const addr = item.address || {};
          const elLike = {
            id: item.place_id,
            lat: parseFloat(item.lat),
            lon: parseFloat(item.lon),
            tags: {
              name: item.name,
              amenity: item.type || 'restaurant',
              cuisine: item.extratags?.cuisine || '',
              'addr:street': addr.road || addr.suburb || addr.neighbourhood || '',
              'addr:city': addr.city || addr.town || addr.municipality || '',
            },
          };

          const spot = enrichOsmElement(elLike, mapped.length);
          if (spot) mapped.push(spot);
        }

        await new Promise((resolve) => setTimeout(resolve, 1050));
      } catch (err) {
        console.warn(`Nominatim query skipped (${q}):`, err.message);
      }
    }

    if (mapped.length > 0) {
      const davaoSpots = mapped.filter((s) =>
        s.location.toLowerCase().includes('davao city')
      );
      const otherSpots = mapped.filter(
        (s) => !s.location.toLowerCase().includes('davao city')
      );

      // Interleave Davao City and Davao del Sur spots so both appear in the first 50 items
      const interleaved = [];
      const maxLen = Math.max(davaoSpots.length, otherSpots.length);
      for (let i = 0; i < maxLen; i++) {
        if (davaoSpots[i]) interleaved.push(davaoSpots[i]);
        if (otherSpots[i]) interleaved.push(otherSpots[i]);
      }

      const merged =
        davaoSpots.length < 6
          ? [...interleaved, ...FALLBACK_DAVAO_DEL_SUR]
          : interleaved;

      console.log(`Loaded ${merged.length} spots (${davaoSpots.length} live Davao City)!`);
      cachedDavaoDelSurSpots = merged;
      cacheTimestamp = Date.now();
      return merged;
    }

    console.warn('Using local Davao del Sur fallback list.');
    return FALLBACK_DAVAO_DEL_SUR;
  })();

  try {
    return await inFlightFetch;
  } finally {
    inFlightFetch = null;
  }
}

fetchLiveDavaoDelSurRestaurants().catch(() => {});

async function getNearbyRestaurants({ radiusKm = 100, query = '' } = {}) {
  const pool = await fetchLiveDavaoDelSurRestaurants();

  const q = String(query || '').trim().toLowerCase();
  const filtered = pool.filter((r) => {
    const withinRadius = !radiusKm || r.distanceKm <= radiusKm;
    const matchesQuery =
      !q ||
      r.name.toLowerCase().includes(q) ||
      r.cuisine.toLowerCase().includes(q) ||
      r.location.toLowerCase().includes(q) ||
      (r.menuTags || []).some((t) => t.toLowerCase().includes(q));
    return withinRadius && matchesQuery;
  });

  return filtered.length > 0 ? filtered : pool;
}

module.exports = { getNearbyRestaurants };