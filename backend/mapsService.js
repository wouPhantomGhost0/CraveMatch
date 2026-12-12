// backend/mapsService.js
const fs = require('fs');
const path = require('path');

const LOCAL_RESTAURANTS_DIR = path.join(__dirname, '..', 'frontend', 'public', 'restaurants');
const PHOTO_CACHE_FILE = path.join(__dirname, 'photoCache.json');
const SUPPORTED_EXTS = ['.jpg', '.jpeg', '.png', '.webp'];

let cachedPhotoMap = null;
let cachedPhotoMapTime = 0;

function getPhotoCacheMap() {
  const now = Date.now();
  if (cachedPhotoMap && now - cachedPhotoMapTime < 5000) {
    return cachedPhotoMap;
  }
  try {
    if (fs.existsSync(PHOTO_CACHE_FILE)) {
      cachedPhotoMap = JSON.parse(fs.readFileSync(PHOTO_CACHE_FILE, 'utf8'));
      cachedPhotoMapTime = now;
      return cachedPhotoMap;
    }
  } catch {
    // Ignore invalid JSON and use fallback
  }
  return {};
}

function savePhotoToCache(restaurantName, imageUrl) {
  const cleanName = String(restaurantName || '').trim();
  const cleanUrl = String(imageUrl || '').trim();
  if (!cleanName || !cleanUrl) return;
  const current = getPhotoCacheMap();
  current[cleanName] = cleanUrl;
  fs.writeFileSync(PHOTO_CACHE_FILE, JSON.stringify(current, null, 2), 'utf8');
  cachedPhotoMap = current;
  cachedPhotoMapTime = Date.now();
}

function toImageSlug(name) {
  return String(name || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function resolveRestaurantImage(shortName, fallbackUrl, fullName = '') {
  const cleanName = String(shortName || '').trim();
  const cleanFull = String(fullName || '').trim();
  if (!cleanName && !cleanFull) return fallbackUrl;

  const photoMap = getPhotoCacheMap();
  if (cleanFull && photoMap[cleanFull]) return photoMap[cleanFull];
  if (cleanName && photoMap[cleanName]) return photoMap[cleanName];

  // Case-insensitive match in photoCache.json
  const lowerTarget = (cleanName || cleanFull).toLowerCase();
  for (const [key, url] of Object.entries(photoMap)) {
    if (key.toLowerCase() === lowerTarget || lowerTarget.includes(key.toLowerCase())) {
      return url;
    }
  }

  try {
    const slug = toImageSlug(cleanName || cleanFull);
    for (const ext of SUPPORTED_EXTS) {
      const candidatePath = path.join(LOCAL_RESTAURANTS_DIR, `${slug}${ext}`);
      if (fs.existsSync(candidatePath)) {
        return `/restaurants/${slug}${ext}`;
      }
    }
  } catch {
    // Ignore filesystem errors
  }

  return fallbackUrl;
}

// Fetch real restaurant photo from Google Maps Places API (if GOOGLE_MAPS_API_KEY is set)
async function fetchGoogleMapsPlacePhoto(restaurantName, locationHint = 'Davao del Sur, Philippines') {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) return null;

  const query = `${restaurantName} ${locationHint}`.trim();
  try {
    // Try Google Places API (New) v1 first
    const v1Res = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'places.displayName,places.photos',
      },
      body: JSON.stringify({ textQuery: query, maxResultCount: 1 }),
      signal: AbortSignal.timeout(8000),
    });

    if (v1Res.ok) {
      const v1Data = await v1Res.json();
      const photoName = v1Data?.places?.[0]?.photos?.[0]?.name;
      if (photoName) {
        const photoUrl = `http://localhost:${process.env.PORT || 5000}/api/google-photo?name=${encodeURIComponent(photoName)}`;
        savePhotoToCache(restaurantName, photoUrl);
        return photoUrl;
      }
    }

    // Fallback to Google Places Text Search (Legacy)
    const legacyUrl = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(query)}&key=${apiKey}`;
    const legacyRes = await fetch(legacyUrl, { signal: AbortSignal.timeout(8000) });
    if (legacyRes.ok) {
      const legacyData = await legacyRes.json();
      const photoRef = legacyData?.results?.[0]?.photos?.[0]?.photo_reference;
      if (photoRef) {
        const photoUrl = `http://localhost:${process.env.PORT || 5000}/api/google-photo?ref=${encodeURIComponent(photoRef)}`;
        savePhotoToCache(restaurantName, photoUrl);
        return photoUrl;
      }
    }
  } catch (err) {
    console.warn(`Google Maps photo lookup skipped for "${restaurantName}":`, err.message);
  }
  return null;
}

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
  {
    id: 13,
    name: 'The Big OKKU Mart, Digos City',
    shortName: 'The Big OKKU Mart',
    cuisine: 'Korean & Ramen',
    avgPrice: 145,
    priceRange: '₱90 – ₱220',
    rating: 4.6,
    distanceKm: 1.0,
    location: 'Mabini Street, Digos City',
    menuTags: ['ramen', 'ramyun', 'korean', 'noodles', 'kimbap', 'milktea'],
    contains: ['gluten', 'dairy', 'spicy'],
    about: 'Korean mart and snack bar serving cooked Shin, Jin, Samyang, and Milky Tonkotsu ramen.',
    image: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 14,
    name: 'Yeong Korean Mart, Digos City',
    shortName: 'Yeong Korean Mart',
    cuisine: 'Korean & Ramen',
    avgPrice: 130,
    priceRange: '₱85 – ₱200',
    rating: 4.5,
    distanceKm: 1.3,
    location: 'Rizal Avenue, Digos City',
    menuTags: ['ramen', 'ramyun', 'korean', 'noodles', 'tteokbokki'],
    contains: ['gluten', 'spicy'],
    about: 'Popular self-cook and freshly prepared Korean ramen spot in downtown Digos.',
    image: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 15,
    name: 'LJ Bakeshop & Foodhaus, Digos City',
    shortName: 'LJ Bakeshop & Foodhaus',
    cuisine: 'Filipino & Noodle House',
    avgPrice: 150,
    priceRange: '₱85 – ₱280',
    rating: 4.5,
    distanceKm: 1.1,
    location: 'Aurora Street, Digos City',
    menuTags: ['noodles', 'lomi', 'batchoy', 'mami', 'pancit', 'filipino'],
    contains: ['pork', 'gluten', 'eggs'],
    about: 'Local Digos favorite for hot batchoy, chicken mami, lomi, and shareable pancit platters.',
    image: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 16,
    name: 'D’Leonor Inland Resort & Cafe, Santa Cruz',
    shortName: 'D’Leonor Cafe Santa Cruz',
    cuisine: 'Cafe & Filipino Dining',
    avgPrice: 180,
    priceRange: '₱110 – ₱320',
    rating: 4.6,
    distanceKm: 14.5,
    location: 'Poblacion, Santa Cruz, Davao del Sur',
    menuTags: ['cafe', 'coffee', 'iced coffee', 'silog', 'filipino', 'pastries', 'snacks'],
    contains: ['dairy', 'gluten'],
    about: 'Cozy cafe and family dining spot in Santa Cruz serving brewed coffee, silog meals, and merienda.',
    image: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 17,
    name: 'Kape Sta. Cruz & Grill, Santa Cruz',
    shortName: 'Kape Sta. Cruz & Grill',
    cuisine: 'Cafe & Grill',
    avgPrice: 160,
    priceRange: '₱95 – ₱280',
    rating: 4.5,
    distanceKm: 14.2,
    location: 'National Highway, Santa Cruz, Davao del Sur',
    menuTags: ['cafe', 'coffee', 'milktea', 'grilled', 'chicken', 'bbq', 'rice meals'],
    contains: ['dairy'],
    about: 'Popular highway stopover in Sta. Cruz known for iced espresso drinks, milktea, and grilled meals.',
    image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 18,
    name: 'Astorga Seaside Seafood & Resto, Santa Cruz',
    shortName: 'Astorga Seaside Resto',
    cuisine: 'Seafood & Filipino',
    avgPrice: 240,
    priceRange: '₱160 – ₱420',
    rating: 4.6,
    distanceKm: 16.0,
    location: 'Astorga, Santa Cruz, Davao del Sur',
    menuTags: ['seafood', 'filipino', 'grilled tuna', 'sinigang', 'pancit', 'rice meals'],
    contains: ['shellfish'],
    about: 'Breezy coastal restaurant in Astorga, Sta. Cruz serving fresh seafood platters and Filipino favorites.',
    image: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 19,
    name: 'Mt. Apo Trailhead Coffee & Bistro, Santa Cruz',
    shortName: 'Mt. Apo Trailhead Coffee',
    cuisine: 'Cafe & Pastries',
    avgPrice: 145,
    priceRange: '₱85 – ₱250',
    rating: 4.7,
    distanceKm: 15.8,
    location: 'Darong / Sibulan, Santa Cruz, Davao del Sur',
    menuTags: ['cafe', 'coffee', 'civet coffee', 'pastries', 'pasta', 'sandwiches'],
    contains: ['dairy', 'gluten'],
    about: 'Scenic cafe in Sta. Cruz highlighting local Mt. Apo specialty coffee, cakes, and light meals.',
    image: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=900&q=80',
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

const RELATED_CRAVINGS = {
  ramen: ['noodles', 'japanese', 'korean', 'soup', 'lomi', 'mami', 'batchoy', 'gyoza'],
  noodles: ['ramen', 'pancit', 'pasta', 'lomi', 'mami', 'chinese'],
  pizza: ['pasta', 'italian', 'burgers'],
  burgers: ['fries', 'american', 'fast food', 'chicken'],
  coffee: ['cafe', 'milktea', 'pastries', 'iced coffee'],
  cafe: ['coffee', 'milktea', 'pastries', 'iced coffee'],
  seafood: ['grilled', 'bbq', 'tuna', 'kinilaw', 'filipino'],
  samgyup: ['korean', 'bbq', 'pork', 'grilled'],
};

let cachedDavaoDelSurSpots = null;
let cacheTimestamp = 0;
let inFlightFetch = null;
const queriedOnDemand = new Set();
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
  let fallbackImage = CUISINE_IMAGES.default;
  const menuTags = [amenity];
  const contains = [];

  if (
    amenity === 'cafe' ||
    rawCuisine.includes('coffee') ||
    lowerName.includes('coffee') ||
    lowerName.includes('cafe') ||
    lowerName.includes('kape') ||
    lowerName.includes('milktea')
  ) {
    cuisineLabel = 'Cafe & Drinks';
    avgPrice = 140;
    priceRange = '₱90 – ₱240';
    fallbackImage = CUISINE_IMAGES.coffee;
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
    fallbackImage = CUISINE_IMAGES.fast_food;
    menuTags.push('chicken', 'burgers', 'fries', 'rice meals', 'fast food');
    contains.push('gluten');
  } else if (rawCuisine.includes('pizza') || lowerName.includes('pizza')) {
    cuisineLabel = 'Pizza & Pasta';
    avgPrice = 280;
    priceRange = '₱220 – ₱450';
    fallbackImage = CUISINE_IMAGES.pizza;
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
    fallbackImage = CUISINE_IMAGES.ramen;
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
    fallbackImage = CUISINE_IMAGES.korean;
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
    fallbackImage = CUISINE_IMAGES.chinese;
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
    fallbackImage = CUISINE_IMAGES.seafood;
    menuTags.push('seafood', 'grilled', 'bbq', 'filipino');
    contains.push('shellfish');
  } else {
    cuisineLabel = rawCuisine
      ? rawCuisine
          .split(';')[0]
          .replace(/_/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase())
      : 'Filipino & Comfort Food';
    fallbackImage = CUISINE_IMAGES.filipino;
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
    image: resolveRestaurantImage(name, fallbackImage),
  };
}

async function queryNominatimSingle(q, startIdx = 0) {
  const viewbox = '125.10,7.35,125.70,6.35';
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=25&bounded=1&viewbox=${viewbox}&q=${encodeURIComponent(q)}`;
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'CraveMatchApp/1.0 (student-project)',
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) return [];
  const results = await response.json();
  const mapped = [];

  for (const item of results) {
    if (!item.name) continue;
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
    const spot = enrichOsmElement(elLike, startIdx + mapped.length);
    if (spot) mapped.push(spot);
  }
  return mapped;
}

async function fetchLiveDavaoDelSurRestaurants() {
  const now = Date.now();
  if (cachedDavaoDelSurSpots && now - cacheTimestamp < CACHE_TTL_MS) {
    return cachedDavaoDelSurSpots.map((spot) => ({
      ...spot,
      image: resolveRestaurantImage(spot.shortName, spot.image),
    }));
  }

  if (inFlightFetch) {
    return inFlightFetch;
  }

  inFlightFetch = (async () => {
    const queries = [
      'restaurant Digos City Davao del Sur',
      'cafe Digos City Davao del Sur',
      'restaurant Davao City',
      'cafe Davao City',
      'restaurant Matina Davao City',
      'restaurant Lanang Davao City',
      'restaurant Santa Cruz Davao del Sur',
      'cafe Santa Cruz Davao del Sur',
      'restaurant Bansalan Davao del Sur',
    ];

    const seenIds = new Set();
    const mapped = [];

    for (const q of queries) {
      try {
        const items = await queryNominatimSingle(q, mapped.length);
        for (const spot of items) {
          if (!seenIds.has(spot.id)) {
            seenIds.add(spot.id);
            mapped.push(spot);
          }
        }
        await new Promise((resolve) => setTimeout(resolve, 1050));
      } catch (err) {
        console.warn(`Nominatim query skipped (${q}):`, err.message);
      }
    }

    const hydratedFallback = FALLBACK_DAVAO_DEL_SUR.map((spot) => ({
      ...spot,
      image: resolveRestaurantImage(spot.shortName, spot.image),
    }));

    if (mapped.length > 0) {
      const davaoSpots = mapped.filter((s) =>
        s.location.toLowerCase().includes('davao city')
      );
      const otherSpots = mapped.filter(
        (s) => !s.location.toLowerCase().includes('davao city')
      );

      const interleaved = [];
      const maxLen = Math.max(davaoSpots.length, otherSpots.length);
      for (let i = 0; i < maxLen; i++) {
        if (davaoSpots[i]) interleaved.push(davaoSpots[i]);
        if (otherSpots[i]) interleaved.push(otherSpots[i]);
      }

      const existingNames = new Set(interleaved.map((s) => s.shortName.toLowerCase()));
      const extraCurated = hydratedFallback.filter(
        (s) => !existingNames.has(s.shortName.toLowerCase())
      );

      const merged = [...extraCurated, ...interleaved];
      console.log(`Loaded ${merged.length} spots (${davaoSpots.length} live Davao City)!`);
      cachedDavaoDelSurSpots = merged;
      cacheTimestamp = Date.now();
      return merged;
    }

    console.warn('Using local Davao del Sur fallback list.');
    cachedDavaoDelSurSpots = hydratedFallback;
    cacheTimestamp = Date.now();
    return hydratedFallback;
  })();

  try {
    return await inFlightFetch;
  } finally {
    inFlightFetch = null;
  }
}

fetchLiveDavaoDelSurRestaurants().catch(() => {});

function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/\bsta\.?\b/g, 'santa')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesText(spot, term) {
  if (!term) return true;
  const t = normalizeText(term);
  const haystack = normalizeText(
    `${spot.name} ${spot.cuisine} ${spot.location} ${(spot.menuTags || []).join(' ')}`
  );
  return haystack.includes(t);
}

async function getNearbyRestaurants({
  radiusKm = 100,
  query = '',
  city = '',
  minResults = 10,
} = {}) {
  let pool = await fetchLiveDavaoDelSurRestaurants();
  const cleanQuery = String(query || '').trim();

  // On-demand live fetch if the user searches a town/query not yet fetched
  if (cleanQuery && !queriedOnDemand.has(cleanQuery.toLowerCase())) {
    queriedOnDemand.add(cleanQuery.toLowerCase());
    try {
      const liveExtras = await queryNominatimSingle(cleanQuery, pool.length);
      if (liveExtras.length > 0) {
        const existingIds = new Set(pool.map((p) => p.id));
        const newOnes = liveExtras.filter((e) => !existingIds.has(e.id));
        if (newOnes.length > 0) {
          pool = [...newOnes, ...pool];
          if (cachedDavaoDelSurSpots) {
            cachedDavaoDelSurSpots = pool;
          }
        }
      }
    } catch {
      // Ignore on-demand network timeouts and continue with pool
    }
  }

  const q = cleanQuery.toLowerCase();
  const targetCity = String(city || '').trim().toLowerCase();

  const isInCity = (spot) =>
    !targetCity ||
    normalizeText(spot.location).includes(normalizeText(targetCity)) ||
    normalizeText(spot.name).includes(normalizeText(targetCity));

  const isWithinRadius = (spot) => !radiusKm || spot.distanceKm <= radiusKm;

  const picked = [];
  const seenIds = new Set();
  const addSpots = (list) => {
    for (const spot of list) {
      if (!seenIds.has(spot.id)) {
        seenIds.add(spot.id);
        picked.push(spot);
      }
    }
  };

  addSpots(pool.filter((r) => isInCity(r) && isWithinRadius(r) && matchesText(r, q)));

  if (picked.length < minResults && q) {
    const related = RELATED_CRAVINGS[q] || [];
    if (related.length > 0) {
      addSpots(
        pool.filter(
          (r) =>
            isInCity(r) &&
            isWithinRadius(r) &&
            related.some((rel) => matchesText(r, rel))
        )
      );
    }
  }

  if (picked.length < minResults && q) {
    const nearbyExact = pool
      .filter((r) => matchesText(r, q))
      .sort((a, b) => a.distanceKm - b.distanceKm);
    addSpots(nearbyExact);
  }

  if (picked.length < minResults) {
    addSpots(pool.filter((r) => isInCity(r)));
  }
  if (picked.length < minResults) {
    addSpots([...pool].sort((a, b) => a.distanceKm - b.distanceKm));
  }

  return picked;
}

module.exports = {
  getNearbyRestaurants,
  resolveRestaurantImage,
  savePhotoToCache,
  fetchGoogleMapsPlacePhoto,
  getPhotoCacheMap,
};