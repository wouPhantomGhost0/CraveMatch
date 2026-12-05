export const normalizeSpot = (spot) => ({
  ...spot,
  shortName: spot.shortName || spot.name,
  distance: spot.distance || `${spot.distanceKm ?? 1.5} km away`,
  priceRange: spot.priceRange || `₱${spot.avgPrice ?? 250}`,
  allergens: spot.allergens || spot.contains || [],
  menuTags: spot.menuTags || [],
});

export const matchesUser = (member, currentUser) => {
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

export const parseBudgetNumber = (rawBudget) => {
  if (!rawBudget) return null;

  const digits = String(rawBudget).replace(/[^0-9.]/g, '');
  const parsed = parseFloat(digits);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

export const matchesRequestedCity = (spot, rawLoc) => {
  const cities = String(rawLoc || '')
    .split(',')
    .map((c) => c.trim().toLowerCase())
    .filter(Boolean);

  if (cities.length === 0) return true;

  const loc = String(spot.location || '').toLowerCase();
  const name = String(spot.name || '').toLowerCase();

  return cities.some((cleanLoc) => {
    // Distinguish "Davao" / "Davao City" from "Davao del Sur" / "Davao-Cotabato Highway" in Digos
    if (cleanLoc === 'davao' || cleanLoc === 'davao city') {
      const isOtherMunicipality =
        loc.includes('digos') ||
        loc.includes('santa cruz') ||
        loc.includes('bansalan') ||
        loc.includes('padada') ||
        loc.includes('hagonoy') ||
        loc.includes('sulop') ||
        loc.includes('malalag');
      return (loc.includes('davao city') || name.includes('davao city')) && !isOtherMunicipality;
    }

    return loc.includes(cleanLoc) || name.includes(cleanLoc);
  });
};

export const filterAndRankSpotsByFourFactors = ({
  spots,
  members = [],
  locationPref = '',
  personalBudget = '',
  personalWants = [],
  personalAvoids = [],
  targetCount = 10,
}) => {
  const memberBudgets = members
    .map((m) => parseBudgetNumber(m.budget))
    .filter((b) => b !== null);
  const myParsedBudget = parseBudgetNumber(personalBudget);
  if (myParsedBudget !== null) memberBudgets.push(myParsedBudget);

  const maxAllowedBudget =
    memberBudgets.length > 0 ? Math.min(...memberBudgets) : null;

  const allAvoids = Array.from(
    new Set(
      [
        ...members.flatMap((m) => m.cannotEat || []),
        ...personalAvoids,
      ]
        .map((x) => x.trim().toLowerCase())
        .filter(Boolean)
    )
  );

  const allWants = Array.from(
    new Set(
      [
        ...members.flatMap((m) => m.wantsToTry || []),
        ...personalWants,
      ]
        .map((x) => x.trim().toLowerCase())
        .filter(Boolean)
    )
  );

  const cleanLoc = String(locationPref || '').trim().toLowerCase();

  // Filter the deck pool to the requested city/cities first whenever matching spots exist
  const cityMatchedPool = cleanLoc
    ? spots.filter((s) => matchesRequestedCity(s, cleanLoc))
    : spots;
  const activePool = cityMatchedPool.length > 0 ? cityMatchedPool : spots;

  const scored = activePool.map((spot) => {
    let score = 50;
    const price = spot.avgPrice || 250;

    const searchableText = [
      spot.name,
      spot.cuisine,
      spot.about,
      ...(spot.allergens || []),
      ...(spot.menuTags || []),
    ]
      .join(' ')
      .toLowerCase();

    // Factor 4: Heavy penalty for allergens/limitations so unsafe spots sink to the bottom
    const conflictCount = allAvoids.filter((avoid) =>
      searchableText.includes(avoid)
    ).length;
    score -= conflictCount * 100;

    // Factor 1: Location boost
    const locMatch = matchesRequestedCity(spot, cleanLoc);
    if (cleanLoc) {
      score += locMatch ? 40 : -25;
    }

    // Factor 2: Budget boost
    if (maxAllowedBudget !== null) {
      if (price <= maxAllowedBudget) {
        score += 30;
      } else if (price <= maxAllowedBudget * 1.5) {
        score += 10;
      } else {
        score -= 10;
      }
    }

    // Factor 3: Foods & drinks wanted boost
    const matchedWants = allWants.filter((want) =>
      searchableText.includes(want)
    );
    score += matchedWants.length * 20;

    return {
      ...spot,
      factorScore: score,
      matchedWants,
      hasConflict: conflictCount > 0,
      withinBudget: maxAllowedBudget === null || price <= maxAllowedBudget,
      withinLocation: locMatch,
    };
  });

  scored.sort((a, b) => b.factorScore - a.factorScore);

  const safeFirst = scored.filter((s) => !s.hasConflict);
  const rest = scored.filter((s) => s.hasConflict);

  return [...safeFirst, ...rest].slice(0, targetCount);
};

export const isStrictGmailFormat = (email) => {
  const cleaned = String(email || '').trim().toLowerCase();
  if (!cleaned.endsWith('@gmail.com')) return false;

  const local = cleaned.slice(0, -10);
  if (local.length < 6 || local.length > 30) return false;
  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;

  return /^[a-z0-9.]+$/.test(local);
};