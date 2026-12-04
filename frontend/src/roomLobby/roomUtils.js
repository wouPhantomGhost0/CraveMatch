export const normalizeSpot = (spot) => ({
  ...spot,
  shortName: spot.shortName || spot.name,
  distance: spot.distance || `${spot.distanceKm ?? 1.5} km away`,
  priceRange: spot.priceRange || `₱${spot.avgPrice ?? 250}`,
  allergens: spot.allergens || spot.contains || [],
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
  if (!rawBudget) return 350;

  const digits = String(rawBudget).replace(/[^0-9.]/g, '');
  const parsed = parseFloat(digits);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 350;
};

export const isStrictGmailFormat = (email) => {
  const cleaned = String(email || '').trim().toLowerCase();
  if (!cleaned.endsWith('@gmail.com')) return false;

  const local = cleaned.slice(0, -10);
  if (local.length < 6 || local.length > 30) return false;
  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;

  return /^[a-z0-9.]+$/.test(local);
};
