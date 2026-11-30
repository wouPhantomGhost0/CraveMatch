// backend/analytics.js
function parseBudget(value) {
  const n = parseFloat(String(value ?? '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) && n > 0 ? n : null;
}

// The group can only spend what its tightest member can
function getGroupBudget(members) {
  const budgets = members.map((m) => parseBudget(m.budget)).filter((b) => b !== null);
  return budgets.length ? Math.min(...budgets) : null;
}

// Everything anyone in the group cannot eat
function getGroupRestrictions(members) {
  const all = new Set();
  members.forEach((m) =>
    (m.cannotEat || []).forEach((item) => {
      const clean = String(item).trim().toLowerCase();
      if (clean) all.add(clean);
    })
  );
  return [...all];
}

function rankRestaurants(restaurants, members, options = {}) {
  const { radiusKm = null, votes = {}, limit = 3 } = options;
  const groupBudget = getGroupBudget(members);
  const restrictions = getGroupRestrictions(members);

  const ranked = [];
  for (const r of restaurants) {
    const contains = (r.contains || []).map((t) => String(t).toLowerCase());
    if (restrictions.some((x) => contains.includes(x))) continue;   // dietary clash
    if (groupBudget !== null && r.avgPrice > groupBudget) continue;  // too expensive
    if (radiusKm !== null && r.distanceKm > radiusKm) continue;      // too far



    const memberCount = Math.max(1, members.length);
    const voteCount = votes[r.id] || 0;
    const voteShare = Math.min(1, (votes[r.id] || 0) / memberCount);
    const votePts = voteShare * 80;
    const ratingPts = ((r.rating || 0)/5) * 12; // for tie-breaker
    const nearPts = radiusKm ? Math.max(0, 1 - r.distanceKm / radiusKm) * 8:0; // for tie-breaker

    ranked.push({
      ...r,
      voteCount,
      totalMembers: memberCount,
      score: Math.round(votePts + ratingPts + nearPts),
    });
  }

  ranked.sort((a, b) => b.score - a.score);
  return { groupBudget, restrictions, top: ranked.slice(0, limit) };
}

module.exports = { parseBudget, getGroupBudget, getGroupRestrictions, rankRestaurants };