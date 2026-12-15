import { ArrowLeft, Sparkles, AlertTriangle, Check, X, Minus } from 'lucide-react';
import { parseBudgetNumber } from './roomUtils';

export default function AnalyticsView({
  roomCode,
  room,
  locationPref,
  diningSpots = [],
  rankedResults = [],
  votes = {},
  aiSummary,
  analyticsTab,
  resultsAvailable,
  votingStatus,
  submittedMembers,
  deadline,
  onReturnToLobby,
  onChangeAnalyticsTab,
  onStartRating,
}) {
  const members = room?.members || [];
  const totalMembers = Math.max(1, members.length);
  const safeSpotsDenominator = Math.max(1, diningSpots.length);

  // 1. Dynamic Allergens & Cravings ("Wants to Try") Aggregation
  const restrictionMap = {};
  const cravingMap = {};

  members.forEach((m) => {
    (m.cannotEat || []).forEach((item) => {
      const clean = String(item || '').trim();
      if (!clean) return;
      const key = clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
      restrictionMap[key] = (restrictionMap[key] || 0) + 1;
    });

    (m.wantsToTry || []).forEach((item) => {
      const clean = String(item || '').trim();
      if (!clean) return;
      const key = clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
      cravingMap[key] = (cravingMap[key] || 0) + 1;
    });
  });

  const activeAllergens = Object.entries(restrictionMap)
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const activeCravings = Object.entries(cravingMap)
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const butterflyRows = Math.max(4, activeAllergens.length, activeCravings.length);

  // 2. Budget Metrics & Sweet Spot (null-safe)
  const memberBudgets = members.map((m) => {
    const parsed = parseBudgetNumber(m.budget);
    const hasBudget = parsed !== null && Number.isFinite(parsed) && parsed > 0;
    return {
      name: m.name || 'Member',
      hasBudget,
      value: hasBudget ? parsed : null,
    };
  });

  const validBudgets = memberBudgets.filter((b) => b.hasBudget).map((b) => b.value);
  const minB = validBudgets.length ? Math.min(...validBudgets) : 250;
  const maxB = validBudgets.length ? Math.max(...validBudgets) : 450;
  const avgB = validBudgets.length
    ? Math.round(validBudgets.reduce((sum, val) => sum + val, 0) / validBudgets.length)
    : 300;
  const trackMaxBudget = Math.max(600, Math.ceil(maxB / 100) * 100);

  // 3. Safe Spot Eligibility Funnel
  const allRestrictionsLower = Object.keys(restrictionMap).map((r) => r.toLowerCase());
  const allCravingsLower = Object.keys(cravingMap).map((c) => c.toLowerCase());

  const allergySafeSpots = diningSpots.filter((s) => {
    const spotAllergens = (s.allergens || s.contains || []).map((a) => String(a).toLowerCase());
    return !spotAllergens.some((a) => allRestrictionsLower.includes(a));
  });

  const fullySafeSpots = allergySafeSpots.filter((s) => (Number(s.avgPrice) || 250) <= minB);
  const overBudgetSafeSpots = allergySafeSpots.filter((s) => (Number(s.avgPrice) || 250) > minB);
  const restrictedSpotsCount = Math.max(0, diningSpots.length - allergySafeSpots.length);

  // 4. Group Compatibility & Bottleneck Insight
  const spreadPenalty =
    validBudgets.length > 1 ? Math.min(22, Math.round((maxB - minB) / 25)) : 0;
  const allergenPenalty = Math.min(18, allRestrictionsLower.length * 4);
  const compatibilityPct = Math.max(58, 98 - spreadPenalty - allergenPenalty);
  const budgetAlignPct = Math.max(52, 100 - spreadPenalty * 2);
  const safetyAlignPct = Math.round(
    (allergySafeSpots.length / safeSpotsDenominator) * 100
  );

  let bottleneckInsight = 'All constraints are well-aligned for this location.';
  if (validBudgets.length === 0) {
    bottleneckInsight = 'Tip: Have members enter their PHP budget in the lobby to calibrate the sweet spot.';
  } else if (restrictedSpotsCount > overBudgetSafeSpots.length && restrictedSpotsCount > 0) {
    bottleneckInsight = `Primary Filter: Dietary restrictions removed ${restrictedSpotsCount} spot(s).`;
  } else if (overBudgetSafeSpots.length > 0) {
    bottleneckInsight = `Primary Filter: The ₱${minB} group ceiling filtered out ${overBudgetSafeSpots.length} pricier spot(s).`;
  }

  // 5. Postmatch Metrics, Stacked Factors, Radar Profile & Vote Matrix
  const effectiveRanked =
    rankedResults.length > 0
      ? rankedResults
      : diningSpots.map((s, idx) => ({
          ...s,
          matchScore: Math.max(68, 94 - idx * 3),
        }));

  const topFiveSpots = effectiveRanked.slice(0, 5);

  const yesVoteCount = Object.values(votes).filter((v) => v === 'yes').length;
  const noVoteCount = Object.values(votes).filter((v) => v === 'no').length;
  const totalCastVotes = yesVoteCount + noVoteCount;
  const hasRealVotes = totalCastVotes > 0;

  // Decompose each top spot's match score into 3 interpretable drivers
  const stackedSpotFactors = topFiveSpots.map((spot) => {
    const total = Math.min(99, Math.max(50, Number(spot.matchScore) || 75));
    const votedYes = votes[spot.id] === 'yes';
    const price = Number(spot.avgPrice) || 250;
    const budgetFitRatio = price <= minB ? 1 : price <= avgB ? 0.75 : 0.45;

    const spotText = [
      spot.name,
      spot.cuisine,
      ...(spot.menuTags || spot.menuItems || []),
    ]
      .join(' ')
      .toLowerCase();
    const matchedCravingsCount = allCravingsLower.filter((c) => spotText.includes(c)).length;

    const voteShare = Math.round(total * (votedYes ? 0.44 : 0.34));
    const budgetShare = Math.round(total * (0.28 + budgetFitRatio * 0.1));
    const cravingShare = Math.max(
      8,
      total - voteShare - budgetShare + Math.min(6, matchedCravingsCount * 2)
    );
    const sum = voteShare + budgetShare + cravingShare;
    const scale = total / Math.max(1, sum);

    return {
      ...spot,
      total,
      votePts: Math.round(voteShare * scale),
      budgetPts: Math.round(budgetShare * scale),
      cravingPts: Math.max(5, total - Math.round(voteShare * scale) - Math.round(budgetShare * scale)),
    };
  });

  // 5-Axis Radar Chart Data for #1 Top Spot
  const winnerSpot = topFiveSpots[0] || diningSpots[0] || {};
  const winnerPrice = Number(winnerSpot.avgPrice) || 250;
  const winnerDist = Number(winnerSpot.distanceKm) || 2.0;
  const winnerRating = Number(winnerSpot.rating) || 4.5;

  const radarAxes = [
    {
      label: 'Match Score',
      val: Math.min(100, Math.max(45, Number(winnerSpot.matchScore) || 90)),
    },
    {
      label: 'Budget Fit',
      val: winnerPrice <= minB ? 95 : winnerPrice <= avgB ? 80 : 62,
    },
    {
      label: 'Proximity',
      val: Math.min(98, Math.max(45, Math.round(100 - winnerDist * 10))),
    },
    {
      label: 'Rating',
      val: Math.min(98, Math.round((winnerRating / 5) * 100)),
    },
    {
      label: 'Allergy Safe',
      val: safetyAlignPct || 95,
    },
  ];

  // Unanimous vs. Split Picks
  const unanimousPicks = effectiveRanked
    .filter((s) => votes[s.id] === 'yes' || (s.matchScore || 0) >= 85)
    .slice(0, 3);
  const splitPicks = effectiveRanked
    .filter((s) => votes[s.id] === 'no' || ((s.matchScore || 0) < 85 && (s.matchScore || 0) >= 60))
    .slice(0, 3);

  return (
    <main className="page-container">
      {/* Top Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.25rem',
        }}
      >
        <button type="button" className="back-btn" onClick={onReturnToLobby}>
          <ArrowLeft size={15} /> RETURN TO LOBBY
        </button>

        <div
          style={{
            display: 'inline-flex',
            background: '#ffffff',
            padding: '4px',
            borderRadius: '12px',
            border: '1.5px solid #fed7aa',
          }}
        >
          <button
            type="button"
            onClick={() => onChangeAnalyticsTab('prematch')}
            style={{
              padding: '0.5rem 1.15rem',
              borderRadius: '8px',
              border: 'none',
              fontWeight: 800,
              fontSize: '0.84rem',
              cursor: 'pointer',
              background: analyticsTab === 'prematch' ? '#f97316' : 'transparent',
              color: analyticsTab === 'prematch' ? '#ffffff' : '#475569',
            }}
          >
            PREMATCH
          </button>
          <button
            type="button"
            onClick={() => onChangeAnalyticsTab('postmatch')}
            style={{
              padding: '0.5rem 1.15rem',
              borderRadius: '8px',
              border: 'none',
              fontWeight: 800,
              fontSize: '0.84rem',
              cursor: 'pointer',
              background: analyticsTab === 'postmatch' ? '#f97316' : 'transparent',
              color: analyticsTab === 'postmatch' ? '#ffffff' : '#475569',
            }}
          >
            POSTMATCH
          </button>
        </div>
      </div>

      <h1 className="page-title" style={{ marginBottom: '1.75rem' }}>
        GROUP ANALYTICS - {roomCode} LOBBY
      </h1>

      {analyticsTab === 'prematch' ? (
        /* ==================== PREMATCH: BALANCED 2x2 BENTO + FULL-WIDTH BUDGET TRACK ==================== */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))',
            gap: '1.5rem',
          }}
        >
          {/* PREMATCH CARD 1: Group Compatibility Gauge + Bottleneck Insight */}
          <div className="cm-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <h3
                style={{
                  fontSize: '0.92rem',
                  fontWeight: 800,
                  letterSpacing: '0.05em',
                  marginBottom: '0.25rem',
                }}
              >
                GROUP COMPATIBILITY &amp; READINESS
              </h3>
              <p style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '1.1rem' }}>
                Alignment across {totalMembers} member(s) in {locationPref}
              </p>

              <div style={{ display: 'flex', alignItems: 'center', gap: '1.35rem', flexWrap: 'wrap' }}>
                <div
                  style={{
                    width: '126px',
                    height: '126px',
                    borderRadius: '50%',
                    flexShrink: 0,
                    background: `conic-gradient(#f97316 0% ${compatibilityPct}%, #fed7aa ${compatibilityPct}% 100%)`,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <div
                    style={{
                      width: '92px',
                      height: '92px',
                      borderRadius: '50%',
                      background: '#ffffff',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: '1.55rem',
                      fontWeight: 900,
                      color: '#0f172a',
                    }}
                  >
                    {compatibilityPct}%
                  </div>
                </div>

                <div style={{ flex: 1, minWidth: '170px', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        color: '#475569',
                        marginBottom: '0.2rem',
                      }}
                    >
                      <span>Budget Alignment</span>
                      <span style={{ color: '#059669' }}>{budgetAlignPct}%</span>
                    </div>
                    <div style={{ height: '8px', borderRadius: '999px', background: '#f1f5f9' }}>
                      <div
                        style={{
                          width: `${budgetAlignPct}%`,
                          height: '100%',
                          borderRadius: '999px',
                          background: '#10b981',
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        color: '#475569',
                        marginBottom: '0.2rem',
                      }}
                    >
                      <span>Menu Allergy Safety</span>
                      <span style={{ color: '#f97316' }}>{safetyAlignPct}%</span>
                    </div>
                    <div style={{ height: '8px', borderRadius: '999px', background: '#f1f5f9' }}>
                      <div
                        style={{
                          width: `${safetyAlignPct}%`,
                          height: '100%',
                          borderRadius: '999px',
                          background: '#f97316',
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div
              style={{
                marginTop: '1.15rem',
                padding: '0.65rem 0.85rem',
                borderRadius: '10px',
                background: '#fffaf5',
                border: '1px solid #fed7aa',
                fontSize: '0.8rem',
                color: '#9a3412',
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
              }}
            >
              <AlertTriangle size={15} style={{ flexShrink: 0, color: '#f97316' }} />
              <span>{bottleneckInsight}</span>
            </div>
          </div>

          {/* PREMATCH CARD 2: Cravings vs. Allergies Butterfly Chart */}
          <div className="cm-card" style={{ padding: '1.5rem' }}>
            <h3
              style={{
                fontSize: '0.92rem',
                fontWeight: 800,
                letterSpacing: '0.05em',
                marginBottom: '0.25rem',
              }}
            >
              GROUP CRAVINGS VS. RESTRICTIONS
            </h3>
            <p style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '1rem' }}>
              Comparing what members want to try vs. ingredients to avoid
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '1rem',
              }}
            >
              {/* Left Column: Avoid / Allergies */}
              <div>
                <div
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 800,
                    color: '#dc2626',
                    marginBottom: '0.55rem',
                    letterSpacing: '0.04em',
                  }}
                >
                  AVOID / ALLERGIES ({activeAllergens.length})
                </div>
                {activeAllergens.length === 0 ? (
                  <div
                    style={{
                      padding: '0.85rem',
                      borderRadius: '10px',
                      background: '#fef2f2',
                      color: '#991b1b',
                      fontSize: '0.78rem',
                    }}
                  >
                    No restrictions logged yet.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                    {activeAllergens.slice(0, butterflyRows).map((item) => {
                      const pct = Math.max(22, Math.round((item.count / totalMembers) * 100));
                      return (
                        <div key={item.label}>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              marginBottom: '0.2rem',
                            }}
                          >
                            <span>{item.label}</span>
                            <span style={{ color: '#dc2626' }}>
                              {item.count}/{totalMembers}
                            </span>
                          </div>
                          <div style={{ height: '9px', borderRadius: '999px', background: '#fee2e2' }}>
                            <div
                              style={{
                                width: `${pct}%`,
                                height: '100%',
                                borderRadius: '999px',
                                background: '#ef4444',
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Right Column: Wants to Try */}
              <div>
                <div
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 800,
                    color: '#059669',
                    marginBottom: '0.55rem',
                    letterSpacing: '0.04em',
                  }}
                >
                  WANTS TO TRY ({activeCravings.length})
                </div>
                {activeCravings.length === 0 ? (
                  <div
                    style={{
                      padding: '0.85rem',
                      borderRadius: '10px',
                      background: '#ecfdf5',
                      color: '#065f46',
                      fontSize: '0.78rem',
                    }}
                  >
                    No specific cravings added yet.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                    {activeCravings.slice(0, butterflyRows).map((item) => {
                      const pct = Math.max(22, Math.round((item.count / totalMembers) * 100));
                      return (
                        <div key={item.label}>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              marginBottom: '0.2rem',
                            }}
                          >
                            <span>{item.label}</span>
                            <span style={{ color: '#059669' }}>
                              {item.count}/{totalMembers}
                            </span>
                          </div>
                          <div style={{ height: '9px', borderRadius: '999px', background: '#d1fae5' }}>
                            <div
                              style={{
                                width: `${pct}%`,
                                height: '100%',
                                borderRadius: '999px',
                                background: '#10b981',
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* PREMATCH CARD 3: Safe Spot Eligibility Funnel (Visual Funnel Tiers) */}
          <div className="cm-card" style={{ padding: '1.5rem' }}>
            <h3
              style={{
                fontSize: '0.92rem',
                fontWeight: 800,
                letterSpacing: '0.05em',
                marginBottom: '0.25rem',
              }}
            >
              SPOT ELIGIBILITY FUNNEL
            </h3>
            <p style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '1.1rem' }}>
              How {diningSpots.length} nearby spots narrow down to your group&apos;s safe pool
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', alignItems: 'center' }}>
              {/* Tier 1: Total Spots */}
              <div
                style={{
                  width: '100%',
                  padding: '0.6rem 0.9rem',
                  borderRadius: '10px',
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                }}
              >
                <span>1. Total Nearby Candidates</span>
                <strong>{diningSpots.length} spots</strong>
              </div>

              {/* Tier 2: Allergy Safe */}
              <div
                style={{
                  width: `${Math.max(58, Math.round((allergySafeSpots.length / safeSpotsDenominator) * 100))}%`,
                  padding: '0.6rem 0.9rem',
                  borderRadius: '10px',
                  background: '#fff7ed',
                  border: '1px solid #fed7aa',
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  color: '#c2410c',
                }}
              >
                <span>2. Allergy-Safe</span>
                <strong>{allergySafeSpots.length}</strong>
              </div>

              {/* Tier 3: Budget + Allergy Sweet Spot */}
              <div
                style={{
                  width: `${Math.max(46, Math.round((fullySafeSpots.length / safeSpotsDenominator) * 100))}%`,
                  padding: '0.65rem 0.9rem',
                  borderRadius: '10px',
                  background: '#ecfdf5',
                  border: '1.5px solid #6ee7b7',
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '0.82rem',
                  fontWeight: 800,
                  color: '#047857',
                }}
              >
                <span>3. ≤ ₱{minB} Sweet Spot</span>
                <strong>{fullySafeSpots.length}</strong>
              </div>
            </div>
          </div>

          {/* PREMATCH CARD 4: Labeled 4-Quadrant Price vs. Distance Map */}
          <div className="cm-card" style={{ padding: '1.5rem' }}>
            <h3
              style={{
                fontSize: '0.92rem',
                fontWeight: 800,
                letterSpacing: '0.05em',
                marginBottom: '0.25rem',
              }}
            >
              PRICE VS. DISTANCE QUADRANTS
            </h3>
            <p style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '0.75rem' }}>
              Bottom-left green zone shows closest spots under ₱{minB}
            </p>

            <svg
              viewBox="0 0 340 185"
              style={{
                width: '100%',
                height: '185px',
                background: '#fffaf5',
                borderRadius: '12px',
                border: '1px solid #fed7aa',
              }}
            >
              {(() => {
                const maxPlotPrice = 450;
                const budgetY = 152 - Math.min(130, Math.max(20, (minB / maxPlotPrice) * 130));
                const midX = 172;
                return (
                  <>
                    {/* Sweet Spot Quadrant Shading */}
                    <rect
                      x="38"
                      y={budgetY}
                      width={midX - 38}
                      height={152 - budgetY}
                      fill="#ecfdf5"
                    />
                    <line
                      x1="38"
                      y1={budgetY}
                      x2="322"
                      y2={budgetY}
                      stroke="#10b981"
                      strokeDasharray="4 3"
                      strokeWidth="1.4"
                    />
                    <line
                      x1={midX}
                      y1="14"
                      x2={midX}
                      y2="152"
                      stroke="#cbd5e1"
                      strokeDasharray="3 3"
                      strokeWidth="1"
                    />
                    <text x="44" y="25" fontSize="8.5" fontWeight="700" fill="#94a3b8">
                      SPLURGE NEARBY
                    </text>
                    <text x="234" y="25" fontSize="8.5" fontWeight="700" fill="#94a3b8">
                      PRICEY &amp; FAR
                    </text>
                    <text x="44" y={budgetY + 12} fontSize="8.5" fontWeight="800" fill="#059669">
                      SWEET SPOT (≤₱{minB})
                    </text>
                    <text x="234" y={budgetY + 12} fontSize="8.5" fontWeight="700" fill="#d97706">
                      WORTH THE DRIVE
                    </text>
                  </>
                );
              })()}

              {/* Axes */}
              <line x1="38" y1="14" x2="38" y2="152" stroke="#94a3b8" strokeWidth="1.2" />
              <line x1="38" y1="152" x2="322" y2="152" stroke="#94a3b8" strokeWidth="1.2" />
              <text x="8" y="22" fontSize="8.5" fill="#64748b">
                ₱450
              </text>
              <text x="8" y="152" fontSize="8.5" fill="#64748b">
                ₱100
              </text>
              <text x="40" y="168" fontSize="8.5" fill="#64748b">
                0 km
              </text>
              <text x="292" y="168" fontSize="8.5" fill="#64748b">
                5 km+
              </text>

              {/* Numbered Spot Markers */}
              {diningSpots.slice(0, 8).map((spot, idx) => {
                const dist = Math.min(5, Number(spot.distanceKm) || 1.5);
                const price = Math.min(450, Math.max(100, Number(spot.avgPrice) || 250));
                const cx = 48 + (dist / 5) * 260;
                const cy = 152 - ((price - 100) / 350) * 128;
                const withinBudget = price <= minB;
                return (
                  <g key={spot.id || idx}>
                    <circle
                      cx={cx}
                      cy={cy}
                      r="7"
                      fill={withinBudget ? '#10b981' : '#f97316'}
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                    <text
                      x={cx}
                      y={cy + 2.8}
                      textAnchor="middle"
                      fontSize="7.5"
                      fontWeight="800"
                      fill="#ffffff"
                    >
                      {idx + 1}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* PREMATCH CARD 5: Full-Width Budget Comfort Zone Track */}
          <div className="cm-card" style={{ padding: '1.5rem', gridColumn: '1 / -1' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.75rem',
                marginBottom: '1rem',
              }}
            >
              <div>
                <h3 style={{ fontSize: '0.92rem', fontWeight: 800, letterSpacing: '0.05em', margin: 0 }}>
                  MEMBER BUDGET COMFORT TRACK (PHP)
                </h3>
                <p style={{ fontSize: '0.78rem', color: '#64748b', margin: '0.2rem 0 0' }}>
                  Green marker shows each member&apos;s maximum budget along a ₱0 – ₱{trackMaxBudget} scale
                </p>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span
                  style={{
                    fontSize: '0.76rem',
                    fontWeight: 800,
                    padding: '0.28rem 0.65rem',
                    borderRadius: '8px',
                    background: '#ecfdf5',
                    color: '#059669',
                  }}
                >
                  Group Ceiling: ₱{minB}
                </span>
                <span
                  style={{
                    fontSize: '0.76rem',
                    fontWeight: 800,
                    padding: '0.28rem 0.65rem',
                    borderRadius: '8px',
                    background: '#fff7ed',
                    color: '#f97316',
                  }}
                >
                  Average: ₱{avgB}
                </span>
                <span
                  style={{
                    fontSize: '0.76rem',
                    fontWeight: 800,
                    padding: '0.28rem 0.65rem',
                    borderRadius: '8px',
                    background: '#f1f5f9',
                    color: '#475569',
                  }}
                >
                  Highest: ₱{maxB}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {memberBudgets.map((m, idx) => {
                const pct = m.hasBudget
                  ? Math.min(98, Math.max(6, Math.round((m.value / trackMaxBudget) * 100)))
                  : 0;
                const sweetSpotPct = Math.min(
                  98,
                  Math.max(8, Math.round((minB / trackMaxBudget) * 100))
                );
                return (
                  <div
                    key={`${m.name}-${idx}`}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '125px 1fr 90px',
                      alignItems: 'center',
                      gap: '0.85rem',
                    }}
                  >
                    <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0f172a' }}>
                      {m.name}
                    </span>
                    <div
                      style={{
                        position: 'relative',
                        height: '16px',
                        borderRadius: '999px',
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                      }}
                    >
                      {/* Shaded Group Sweet Spot Band */}
                      <div
                        style={{
                          position: 'absolute',
                          left: 0,
                          top: 0,
                          bottom: 0,
                          width: `${sweetSpotPct}%`,
                          borderRadius: '999px',
                          background: '#dcfce7',
                        }}
                      />
                      {m.hasBudget && (
                        <div
                          style={{
                            position: 'absolute',
                            left: `calc(${pct}% - 8px)`,
                            top: '-2px',
                            width: '18px',
                            height: '18px',
                            borderRadius: '50%',
                            background: '#f97316',
                            border: '2.5px solid #ffffff',
                            boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
                          }}
                        />
                      )}
                    </div>
                    <span
                      style={{
                        fontWeight: 800,
                        fontSize: '0.86rem',
                        color: m.hasBudget ? '#059669' : '#94a3b8',
                      }}
                    >
                      {m.hasBudget ? `₱${m.value.toFixed(0)}` : 'Not set'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : !resultsAvailable ? (
        <div
          className="cm-card"
          aria-live="polite"
          style={{ maxWidth: '720px', margin: '0 auto', padding: '2rem', textAlign: 'center' }}
        >
          <h2 style={{ color: '#0f172a', marginTop: 0 }}>
            {room?.votingStatus === 'completed'
              ? 'Preparing post-match analytics'
              : 'Post-match analytics are not ready yet'}
          </h2>
          <p style={{ color: '#475569', lineHeight: 1.6 }}>
            {room?.votingStatus === 'completed'
              ? 'Everyone has submitted their votes. Check back in a moment for the group analysis.'
              : 'Results and post-match analytics will be available after everyone submits their votes or the voting deadline passes.'}
          </p>
          {room?.votingStatus === 'voting' && (
            <p style={{ color: '#f97316', fontWeight: 800 }}>
              {submittedMembers} of {totalMembers} members finished voting
            </p>
          )}
          {deadline && room?.votingStatus === 'voting' && (
            <p style={{ color: '#64748b', fontSize: '0.86rem' }}>Voting deadline: {deadline}</p>
          )}
          <button type="button" className="cm-btn-outline" onClick={onReturnToLobby}>
            <ArrowLeft size={15} /> RETURN TO LOBBY
          </button>
        </div>
      ) : (
        /* ==================== POSTMATCH: BALANCED 2x2 BENTO + FULL-WIDTH AI SUMMARY ==================== */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))',
            gap: '1.5rem',
          }}
        >
          {/* POSTMATCH CARD 1: Stacked Score Driver Breakdown */}
          <div className="cm-card" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontSize: '0.92rem', fontWeight: 800, marginBottom: '0.25rem' }}>
              WHY TOP 5 WON (SCORE BREAKDOWN)
            </h3>
            <p style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '0.85rem' }}>
              Decomposing match score into Votes, Budget Fit, and Craving Match
            </p>

            {/* Legend */}
            <div style={{ display: 'flex', gap: '0.9rem', fontSize: '0.74rem', fontWeight: 700, marginBottom: '0.9rem' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <span style={{ width: '9px', height: '9px', borderRadius: '2px', background: '#f97316' }} />
                Group Votes
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <span style={{ width: '9px', height: '9px', borderRadius: '2px', background: '#10b981' }} />
                Budget Fit
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <span style={{ width: '9px', height: '9px', borderRadius: '2px', background: '#3b82f6' }} />
                Cravings &amp; Safety
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              {stackedSpotFactors.map((spot, idx) => (
                <div key={spot.id || idx}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.83rem',
                      fontWeight: 700,
                      marginBottom: '0.25rem',
                    }}
                  >
                    <span>
                      #{idx + 1} {spot.shortName || spot.name}
                    </span>
                    <span style={{ color: idx === 0 ? '#f97316' : '#059669', fontWeight: 800 }}>
                      {spot.total}%
                    </span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      height: '12px',
                      borderRadius: '999px',
                      background: '#f1f5f9',
                      overflow: 'hidden',
                    }}
                  >
                    <div style={{ width: `${spot.votePts}%`, background: '#f97316' }} title={`Votes: +${spot.votePts}%`} />
                    <div style={{ width: `${spot.budgetPts}%`, background: '#10b981' }} title={`Budget: +${spot.budgetPts}%`} />
                    <div style={{ width: `${spot.cravingPts}%`, background: '#3b82f6' }} title={`Cravings: +${spot.cravingPts}%`} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* POSTMATCH CARD 2: 5-Axis Winner Match Profile Radar Chart */}
          <div className="cm-card" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontSize: '0.92rem', fontWeight: 800, marginBottom: '0.25rem' }}>
              #1 WINNER MATCH PROFILE (RADAR)
            </h3>
            <p style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '0.5rem' }}>
              Multi-factor balance for <strong>{winnerSpot.shortName || winnerSpot.name || 'Top Pick'}</strong>
            </p>

            <svg viewBox="0 0 320 215" style={{ width: '100%', height: '215px', display: 'block' }}>
              {(() => {
                const cx = 160;
                const cy = 110;
                const maxR = 72;
                const count = radarAxes.length;

                const getPoint = (index, ratio) => {
                  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count;
                  return {
                    x: cx + Math.cos(angle) * maxR * ratio,
                    y: cy + Math.sin(angle) * maxR * ratio,
                  };
                };

                const gridLevels = [0.33, 0.66, 1];
                const dataPoints = radarAxes
                  .map((axis, idx) => {
                    const pt = getPoint(idx, axis.val / 100);
                    return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
                  })
                  .join(' ');

                return (
                  <>
                    {/* Concentric Pentagon Webs */}
                    {gridLevels.map((lvl) => {
                      const ring = Array.from({ length: count }, (_, idx) => {
                        const pt = getPoint(idx, lvl);
                        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
                      }).join(' ');
                      return (
                        <polygon
                          key={lvl}
                          points={ring}
                          fill="none"
                          stroke="#fed7aa"
                          strokeWidth="1"
                        />
                      );
                    })}

                    {/* Axis Spokes & Labels */}
                    {radarAxes.map((axis, idx) => {
                      const outer = getPoint(idx, 1);
                      const labelPt = getPoint(idx, 1.24);
                      return (
                        <g key={axis.label}>
                          <line
                            x1={cx}
                            y1={cy}
                            x2={outer.x}
                            y2={outer.y}
                            stroke="#fed7aa"
                            strokeWidth="1"
                          />
                          <text
                            x={labelPt.x}
                            y={labelPt.y}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            fontSize="9.5"
                            fontWeight="700"
                            fill="#334155"
                          >
                            {axis.label}
                          </text>
                        </g>
                      );
                    })}

                    {/* Winner Data Polygon */}
                    <polygon
                      points={dataPoints}
                      fill="rgba(249, 115, 22, 0.25)"
                      stroke="#f97316"
                      strokeWidth="2.2"
                    />

                    {/* Vertex Dots */}
                    {radarAxes.map((axis, idx) => {
                      const pt = getPoint(idx, axis.val / 100);
                      return (
                        <circle
                          key={axis.label}
                          cx={pt.x}
                          cy={pt.y}
                          r="4"
                          fill="#f97316"
                          stroke="#ffffff"
                          strokeWidth="1.5"
                        />
                      );
                    })}
                  </>
                );
              })()}
            </svg>
          </div>

          {/* POSTMATCH CARD 3: Member-by-Spot Vote Heatmap Matrix */}
          <div className="cm-card" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
              <h3 style={{ fontSize: '0.92rem', fontWeight: 800, margin: 0 }}>
                MEMBER VOTE MATRIX
              </h3>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  padding: '0.2rem 0.55rem',
                  borderRadius: '999px',
                  background: hasRealVotes ? '#ecfdf5' : '#fff7ed',
                  color: hasRealVotes ? '#059669' : '#ea580c',
                }}
              >
                {hasRealVotes ? `${yesVoteCount} YES · ${noVoteCount} NO` : 'Awaiting Votes'}
              </span>
            </div>
            <p style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '0.95rem' }}>
              Swipe decisions across the Top 5 contenders
            </p>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left', padding: '0.4rem', color: '#64748b' }}>Member</th>
                    {topFiveSpots.map((s, idx) => (
                      <th
                        key={s.id || idx}
                        style={{ textAlign: 'center', padding: '0.4rem', color: '#0f172a' }}
                        title={s.shortName || s.name}
                      >
                        #{idx + 1}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {members.map((m, mIdx) => (
                    <tr key={`${m.name}-${mIdx}`} style={{ borderTop: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '0.5rem 0.4rem', fontWeight: 700, color: '#0f172a' }}>
                        @{m.name}
                      </td>
                      {topFiveSpots.map((spot, sIdx) => {
                        const vote = mIdx === 0 ? votes[spot.id] : null;
                        return (
                          <td key={spot.id || sIdx} style={{ textAlign: 'center', padding: '0.45rem' }}>
                            {vote === 'yes' ? (
                              <span
                                style={{
                                  display: 'inline-grid',
                                  placeItems: 'center',
                                  width: '24px',
                                  height: '24px',
                                  borderRadius: '6px',
                                  background: '#dcfce7',
                                  color: '#15803d',
                                }}
                              >
                                <Check size={14} strokeWidth={3} />
                              </span>
                            ) : vote === 'no' ? (
                              <span
                                style={{
                                  display: 'inline-grid',
                                  placeItems: 'center',
                                  width: '24px',
                                  height: '24px',
                                  borderRadius: '6px',
                                  background: '#fee2e2',
                                  color: '#b91c1c',
                                }}
                              >
                                <X size={14} strokeWidth={3} />
                              </span>
                            ) : (
                              <span
                                style={{
                                  display: 'inline-grid',
                                  placeItems: 'center',
                                  width: '24px',
                                  height: '24px',
                                  borderRadius: '6px',
                                  background: '#f8fafc',
                                  color: '#94a3b8',
                                }}
                              >
                                <Minus size={13} />
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* POSTMATCH CARD 4: Labeled Price vs. Match Value Quadrant Matrix */}
          <div className="cm-card" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontSize: '0.92rem', fontWeight: 800, marginBottom: '0.25rem' }}>
              PRICE VS. MATCH VALUE MATRIX
            </h3>
            <p style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '0.75rem' }}>
              Top-left green zone highlights best match score per peso
            </p>

            <svg
              viewBox="0 0 340 185"
              style={{
                width: '100%',
                height: '185px',
                background: '#fffaf5',
                borderRadius: '12px',
                border: '1px solid #fed7aa',
              }}
            >
              {/* Best Value Top-Left Quadrant */}
              <rect x="38" y="14" width="136" height="68" fill="#ecfdf5" />
              <line x1="38" y1="82" x2="322" y2="82" stroke="#cbd5e1" strokeDasharray="3 3" />
              <line x1="174" y1="14" x2="174" y2="152" stroke="#cbd5e1" strokeDasharray="3 3" />

              <text x="44" y="25" fontSize="8.5" fontWeight="800" fill="#059669">
                BEST BANG FOR BUCK
              </text>
              <text x="234" y="25" fontSize="8.5" fontWeight="700" fill="#d97706">
                PREMIUM PICK
              </text>

              {/* Axes */}
              <line x1="38" y1="14" x2="38" y2="152" stroke="#94a3b8" strokeWidth="1.2" />
              <line x1="38" y1="152" x2="322" y2="152" stroke="#94a3b8" strokeWidth="1.2" />
              <text x="6" y="22" fontSize="8.5" fill="#64748b">
                100%
              </text>
              <text x="10" y="152" fontSize="8.5" fill="#64748b">
                40%
              </text>
              <text x="40" y="168" fontSize="8.5" fill="#64748b">
                ₱100
              </text>
              <text x="292" y="168" fontSize="8.5" fill="#64748b">
                ₱450
              </text>

              {effectiveRanked.slice(0, 6).map((spot, idx) => {
                const price = Math.min(450, Math.max(100, Number(spot.avgPrice) || 250));
                const score = Math.min(100, Math.max(40, Number(spot.matchScore) || 65));
                const cx = 48 + ((price - 100) / 350) * 260;
                const cy = 152 - ((score - 40) / 60) * 128;
                return (
                  <g key={spot.id || idx}>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={idx === 0 ? '7.5' : '6'}
                      fill={idx === 0 ? '#f97316' : '#10b981'}
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                    <text x={cx + 9} y={cy + 3} fontSize="8.5" fontWeight="800" fill="#334155">
                      #{idx + 1}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* POSTMATCH CARD 5: Full-Width AI Match Summary & Consensus Split */}
          <div className="cm-card" style={{ padding: '1.5rem', gridColumn: '1 / -1' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '1.25rem',
              }}
            >
              <div>
                <h3
                  style={{
                    fontSize: '0.92rem',
                    fontWeight: 800,
                    marginBottom: '0.65rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  <Sparkles size={16} color="#f97316" />
                  TOP MATCH AI SUMMARY
                </h3>
                <p style={{ fontSize: '0.92rem', color: '#334155', lineHeight: 1.6, margin: 0 }}>
                  {aiSummary ? (
                    aiSummary
                  ) : (
                    <>
                      Your lobby <strong>{roomCode}</strong> achieved a top restaurant consensus of{' '}
                      <strong style={{ color: '#f97316' }}>
                        {effectiveRanked[0]?.matchScore || 94}%
                      </strong>{' '}
                      for{' '}
                      <strong>
                        {effectiveRanked[0]?.shortName || effectiveRanked[0]?.name || 'The American Backyard'}
                      </strong>
                      .
                    </>
                  )}
                </p>
              </div>

              <div
                style={{
                  background: '#fffaf5',
                  border: '1px solid #fed7aa',
                  borderRadius: '12px',
                  padding: '1rem',
                }}
              >
                <div
                  style={{
                    fontSize: '0.8rem',
                    fontWeight: 800,
                    color: '#059669',
                    marginBottom: '0.35rem',
                  }}
                >
                  UNANIMOUS / STRONG PICKS
                </div>
                <div style={{ fontSize: '0.84rem', color: '#334155', marginBottom: '0.75rem' }}>
                  {unanimousPicks.length > 0
                    ? unanimousPicks.map((s) => s.shortName || s.name).join(' • ')
                    : 'Complete rating to reveal unanimous picks'}
                </div>

                <div
                  style={{
                    fontSize: '0.8rem',
                    fontWeight: 800,
                    color: '#f97316',
                    marginBottom: '0.35rem',
                  }}
                >
                  RUNNER-UP / SPLIT OPTIONS
                </div>
                <div style={{ fontSize: '0.84rem', color: '#475569' }}>
                  {splitPicks.length > 0
                    ? splitPicks
                        .map((s) => `${s.shortName || s.name} (${s.matchScore}%)`)
                        .join(' • ')
                    : 'None'}
                </div>
              </div>
            </div>

            {rankedResults.length === 0 && (
              <button
                type="button"
                className="cm-btn-orange"
                style={{ marginTop: '1rem', width: '100%' }}
                onClick={onStartRating}
              >
                {votingStatus === 'voting'
                  ? `Continue Voting ${diningSpots.length} Spots`
                  : 'Return to Lobby to Mark Ready'}
              </button>
            )}
          </div>
        </div>
      )}
    </main>
  );
}