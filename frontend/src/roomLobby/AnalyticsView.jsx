import {ArrowLeft} from 'lucide-react';
import {parseBudgetNumber} from './roomUtils';

export default function AnalyticsView({
    roomCode, room, locationPref, diningSpots, rankedResults, votes, aiSummary, analyticsTab,
    onReturnToLobby, onChangeAnalyticsTab, onStartRating,
}) {
    const members = room?.members || [];
    const totalMembers = Math.max(1, members.length);

    // 1. Dynamic Allergens & Restrictions (includes custom entries like "shrimp")
    const restrictionMap = {};
    members.forEach((m) => {
      (m.cannotEat || []).forEach((item) => {
        const clean = item.trim();
        if (!clean) return;
        const key = clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
        restrictionMap[key] = (restrictionMap[key] || 0) + 1;
      });
    });

    const dynamicAllergens = Object.entries(restrictionMap).map(([label, count]) => ({
      label,
      count,
    }));
    const fallbackAllergens = ['Pork', 'Shellfish', 'Gluten', 'Peanuts'].map((label) => ({
      label,
      count: 0,
    }));
    const allergenChartData =
      dynamicAllergens.length > 0 ? dynamicAllergens.slice(0, 6) : fallbackAllergens;

    // 2. Budget Metrics & Sweet Spot
    const budgets = members.map((m) => parseBudgetNumber(m.budget));
    const minB = budgets.length ? Math.min(...budgets) : 300;
    const maxB = budgets.length ? Math.max(...budgets) : 450;
    const avgB = budgets.length
      ? Math.round(budgets.reduce((sum, val) => sum + val, 0) / budgets.length)
      : 350;
    const chartMaxBudget = Math.max(maxB, 500);

    // 3. Safe Spot Eligibility Funnel (Allergens + Budget)
    const allRestrictionsLower = Object.keys(restrictionMap).map((r) => r.toLowerCase());
    const fullySafeSpots = diningSpots.filter((s) => {
      const hasAllergen = (s.allergens || []).some((a) =>
        allRestrictionsLower.includes(a.toLowerCase())
      );
      const withinBudget = (s.avgPrice || 250) <= minB;
      return !hasAllergen && withinBudget;
    });
    const allergenSafeOnly = diningSpots.filter((s) => {
      const hasAllergen = (s.allergens || []).some((a) =>
        allRestrictionsLower.includes(a.toLowerCase())
      );
      return !hasAllergen && (s.avgPrice || 250) > minB;
    });
    const restrictedSpotsCount = Math.max(
      0,
      diningSpots.length - fullySafeSpots.length - allergenSafeOnly.length
    );

    // 4. Group Compatibility Breakdown
    const spreadPenalty = Math.min(20, Math.round((maxB - minB) / 25));
    const allergenPenalty = Math.min(15, allRestrictionsLower.length * 4);
    const compatibilityPct = Math.max(60, 98 - spreadPenalty - allergenPenalty);
    const budgetAlignPct = Math.max(55, 100 - spreadPenalty * 2);
    const safetyAlignPct = Math.round(
      ((diningSpots.length - restrictedSpotsCount) / Math.max(1, diningSpots.length)) * 100
    );

    // 5. Postmatch Dynamic Metrics
    const effectiveRanked =
      rankedResults.length > 0
        ? rankedResults
        : diningSpots.map((s) => ({ ...s, matchScore: 70 }));

    // Dynamic Cuisine & Craving Breakdown from rankedResults & votes
    const cuisineGroups = {};
    effectiveRanked.forEach((spot) => {
      const cat = spot.cuisine || 'Local Dining';
      if (!cuisineGroups[cat]) {
        cuisineGroups[cat] = { totalScore: 0, count: 0, yesVotes: 0 };
      }
      cuisineGroups[cat].totalScore += spot.matchScore || 65;
      cuisineGroups[cat].count += 1;
      if (votes[spot.id] === 'yes') {
        cuisineGroups[cat].yesVotes += 1;
      }
    });

    const cuisineBreakdown = Object.entries(cuisineGroups)
      .map(([label, stats]) => {
        const baseAvg = Math.round(stats.totalScore / stats.count);
        const voteBoost = stats.yesVotes * 4;
        return {
          label,
          pct: Math.min(99, Math.max(40, baseAvg + voteBoost)),
        };
      })
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 5);

    // Vote Totals & Consensus vs. Contention
    const yesVoteCount = Object.values(votes).filter((v) => v === 'yes').length;
    const noVoteCount = Object.values(votes).filter((v) => v === 'no').length;
    const totalCastVotes = yesVoteCount + noVoteCount;
    const approvalRatePct =
      totalCastVotes > 0 ? Math.round((yesVoteCount / totalCastVotes) * 100) : 60;

    const unanimousPicks = effectiveRanked
      .filter((s) => votes[s.id] === 'yes' || (s.matchScore || 0) >= 80)
      .slice(0, 3);
    const splitPicks = effectiveRanked
      .filter((s) => votes[s.id] !== 'yes' && (s.matchScore || 0) < 80)
      .slice(0, 3);

    return (
      <main className="page-container">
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
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
              gap: '1.5rem',
            }}
          >
            {/* CHART 1: Group Compatibility Donut + Sub-Metric Bars */}
            <div className="cm-card" style={{ padding: '1.5rem' }}>
              <h3
                style={{
                  fontSize: '0.92rem',
                  fontWeight: 800,
                  letterSpacing: '0.05em',
                  marginBottom: '1.1rem',
                  textAlign: 'center',
                }}
              >
                GROUP COMPATIBILITY
              </h3>
              <div
                style={{
                  width: '144px',
                  height: '144px',
                  borderRadius: '50%',
                  margin: '0 auto',
                  background: `conic-gradient(#f97316 0% ${compatibilityPct}%, #fed7aa ${compatibilityPct}% 100%)`,
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <div
                  style={{
                    width: '108px',
                    height: '108px',
                    borderRadius: '50%',
                    background: '#ffffff',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: '1.8rem',
                    fontWeight: 900,
                    color: '#0f172a',
                  }}
                >
                  {compatibilityPct}%
                </div>
              </div>
              <p
                style={{
                  fontSize: '0.82rem',
                  color: '#64748b',
                  marginTop: '0.85rem',
                  textAlign: 'center',
                }}
              >
                Based on {totalMembers} member(s) in {locationPref}
              </p>

              {/* Compatibility Sub-Factors */}
              <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      color: '#475569',
                    }}
                  >
                    <span>Budget Alignment</span>
                    <span style={{ color: '#059669' }}>{budgetAlignPct}%</span>
                  </div>
                  <div style={{ height: '7px', borderRadius: '999px', background: '#f1f5f9' }}>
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
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      color: '#475569',
                    }}
                  >
                    <span>Menu Allergy Safety</span>
                    <span style={{ color: '#f97316' }}>{safetyAlignPct}%</span>
                  </div>
                  <div style={{ height: '7px', borderRadius: '999px', background: '#f1f5f9' }}>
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

            {/* CHART 2: Dynamic Dietary Preferences & Allergens Column Chart */}
            <div className="cm-card" style={{ padding: '1.5rem' }}>
              <h3
                style={{
                  fontSize: '0.92rem',
                  fontWeight: 800,
                  letterSpacing: '0.05em',
                  marginBottom: '0.35rem',
                }}
              >
                DIETARY PREFERENCES &amp; ALLERGENS
              </h3>
              <p style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '1rem' }}>
                {dynamicAllergens.length > 0
                  ? 'Active restrictions flagged by lobby members'
                  : 'No allergies restricted yet — showing common allergens'}
              </p>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${allergenChartData.length}, 1fr)`,
                  gap: '0.65rem',
                  alignItems: 'end',
                  height: '175px',
                  paddingTop: '0.75rem',
                }}
              >
                {allergenChartData.map((item) => {
                  const pct = Math.max(16, Math.round((item.count / totalMembers) * 100));
                  return (
                    <div
                      key={item.label}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        height: '100%',
                        justifyContent: 'flex-end',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '0.74rem',
                          fontWeight: 800,
                          color: item.count > 0 ? '#f97316' : '#94a3b8',
                          marginBottom: '0.3rem',
                        }}
                      >
                        {item.count}/{totalMembers}
                      </span>
                      <div
                        style={{
                          width: '36px',
                          height: `${pct}%`,
                          background: item.count > 0 ? '#f97316' : '#fed7aa',
                          borderRadius: '8px 8px 0 0',
                          transition: 'height 0.3s',
                        }}
                      />
                      <span
                        style={{
                          fontSize: '0.73rem',
                          fontWeight: 700,
                          color: '#334155',
                          marginTop: '0.45rem',
                          textAlign: 'center',
                        }}
                      >
                        Avoid {item.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* CHART 3: Spot Eligibility Funnel (Stacked Bar + Breakdown) */}
            <div className="cm-card" style={{ padding: '1.5rem' }}>
              <h3
                style={{
                  fontSize: '0.92rem',
                  fontWeight: 800,
                  letterSpacing: '0.05em',
                  marginBottom: '0.35rem',
                }}
              >
                SAFE SPOT ELIGIBILITY FUNNEL
              </h3>
              <p style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '1.1rem' }}>
                How {diningSpots.length} nearby spots filter against group constraints
              </p>

              {/* Stacked Horizontal Bar */}
              <div
                style={{
                  display: 'flex',
                  height: '24px',
                  borderRadius: '999px',
                  overflow: 'hidden',
                  background: '#f1f5f9',
                  marginBottom: '1.1rem',
                }}
              >
                <div
                  style={{
                    width: `${(fullySafeSpots.length / diningSpots.length) * 100}%`,
                    background: '#10b981',
                  }}
                  title="Budget & Allergy Safe"
                />
                <div
                  style={{
                    width: `${(allergenSafeOnly.length / diningSpots.length) * 100}%`,
                    background: '#f97316',
                  }}
                  title="Allergy Safe, Above Min Budget"
                />
                <div
                  style={{
                    width: `${(restrictedSpotsCount / diningSpots.length) * 100}%`,
                    background: '#fecaca',
                  }}
                  title="Contains Restricted Allergen"
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.84rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700 }}>
                    <span
                      style={{
                        width: '11px',
                        height: '11px',
                        borderRadius: '3px',
                        background: '#10b981',
                      }}
                    />
                    Budget &amp; Allergy Safe
                  </span>
                  <strong style={{ color: '#059669' }}>
                    {fullySafeSpots.length} / {diningSpots.length} spots
                  </strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700 }}>
                    <span
                      style={{
                        width: '11px',
                        height: '11px',
                        borderRadius: '3px',
                        background: '#f97316',
                      }}
                    />
                    Safe Menu, Over ₱{minB} Budget
                  </span>
                  <strong style={{ color: '#f97316' }}>
                    {allergenSafeOnly.length} / {diningSpots.length} spots
                  </strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700 }}>
                    <span
                      style={{
                        width: '11px',
                        height: '11px',
                        borderRadius: '3px',
                        background: '#fca5a5',
                      }}
                    />
                    Filtered Out by Allergies
                  </span>
                  <strong style={{ color: '#dc2626' }}>
                    {restrictedSpotsCount} / {diningSpots.length} spots
                  </strong>
                </div>
              </div>
            </div>

            {/* CHART 4: Price vs. Distance Scatter Plot (SVG) */}
            <div className="cm-card" style={{ padding: '1.5rem' }}>
              <h3
                style={{
                  fontSize: '0.92rem',
                  fontWeight: 800,
                  letterSpacing: '0.05em',
                  marginBottom: '0.35rem',
                }}
              >
                SPOT PRICE VS. DISTANCE MAP
              </h3>
              <p style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '0.75rem' }}>
                Green zone marks spots within ₱{minB} group budget
              </p>

              <svg
                viewBox="0 0 320 175"
                style={{
                  width: '100%',
                  height: '175px',
                  background: '#fffaf5',
                  borderRadius: '12px',
                  border: '1px solid #fed7aa',
                }}
              >
                {/* Green Budget Ceiling Zone */}
                {(() => {
                  const maxPlotPrice = 450;
                  const budgetY = 145 - Math.min(125, Math.max(15, (minB / maxPlotPrice) * 125));
                  return (
                    <>
                      <rect
                        x="36"
                        y={budgetY}
                        width="268"
                        height={145 - budgetY}
                        fill="#ecfdf5"
                      />
                      <line
                        x1="36"
                        y1={budgetY}
                        x2="304"
                        y2={budgetY}
                        stroke="#10b981"
                        strokeDasharray="4 3"
                        strokeWidth="1.5"
                      />
                      <text x="242" y={budgetY - 4} fontSize="9" fontWeight="700" fill="#059669">
                        ₱{minB} limit
                      </text>
                    </>
                  );
                })()}

                {/* Axes */}
                <line x1="36" y1="15" x2="36" y2="145" stroke="#cbd5e1" strokeWidth="1.2" />
                <line x1="36" y1="145" x2="304" y2="145" stroke="#cbd5e1" strokeWidth="1.2" />
                <text x="8" y="24" fontSize="9" fill="#64748b">
                  ₱450
                </text>
                <text x="8" y="145" fontSize="9" fill="#64748b">
                  ₱100
                </text>
                <text x="38" y="162" fontSize="9" fill="#64748b">
                  0 km
                </text>
                <text x="272" y="162" fontSize="9" fill="#64748b">
                  5 km+
                </text>

                {/* Restaurant Dots */}
                {diningSpots.map((spot) => {
                  const dist = Math.min(5, Number(spot.distanceKm) || 2);
                  const price = Math.min(450, Math.max(100, Number(spot.avgPrice) || 250));
                  const cx = 44 + (dist / 5) * 250;
                  const cy = 145 - ((price - 100) / 350) * 120;
                  const withinBudget = price <= minB;
                  return (
                    <g key={spot.id}>
                      <circle
                        cx={cx}
                        cy={cy}
                        r="5.5"
                        fill={withinBudget ? '#10b981' : '#f97316'}
                        stroke="#ffffff"
                        strokeWidth="1.5"
                      />
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* CHART 5: Budget Range & Group Sweet Spot Horizontal Bars */}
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
                <h3 style={{ fontSize: '0.92rem', fontWeight: 800, letterSpacing: '0.05em', margin: 0 }}>
                  BUDGET RANGE &amp; GROUP SWEET SPOT (PHP)
                </h3>

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span
                    style={{
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      padding: '0.25rem 0.65rem',
                      borderRadius: '8px',
                      background: '#ecfdf5',
                      color: '#059669',
                    }}
                  >
                    Sweet Spot: ₱{minB}
                  </span>
                  <span
                    style={{
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      padding: '0.25rem 0.65rem',
                      borderRadius: '8px',
                      background: '#fff7ed',
                      color: '#f97316',
                    }}
                  >
                    Group Avg: ₱{avgB}
                  </span>
                  <span
                    style={{
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      padding: '0.25rem 0.65rem',
                      borderRadius: '8px',
                      background: '#f1f5f9',
                      color: '#475569',
                    }}
                  >
                    Max: ₱{maxB}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {members.map((m, idx) => {
                  const val = parseBudgetNumber(m.budget);
                  const barWidth = Math.min(
                    100,
                    Math.max(12, Math.round((val / chartMaxBudget) * 100))
                  );
                  return (
                    <div
                      key={`${m.name}-${idx}`}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '120px 1fr 90px',
                        alignItems: 'center',
                        gap: '0.85rem',
                      }}
                    >
                      <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0f172a' }}>
                        {m.name}
                      </span>
                      <div
                        style={{
                          height: '16px',
                          borderRadius: '999px',
                          background: '#fff7ed',
                          border: '1px solid #fed7aa',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${barWidth}%`,
                            height: '100%',
                            background: 'linear-gradient(90deg, #f97316 0%, #10b981 100%)',
                          }}
                        />
                      </div>
                      <span style={{ fontWeight: 800, fontSize: '0.86rem', color: '#059669' }}>
                        ₱{val.toFixed(0)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* ==================== POSTMATCH ANALYTICS (5 CHARTS & GRAPHS) ==================== */
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
              gap: '1.5rem',
            }}
          >
            {/* POSTMATCH CHART 1: Top 5 Match Score Comparison Bar Chart */}
            <div className="cm-card" style={{ padding: '1.5rem' }}>
              <h3 style={{ fontSize: '0.92rem', fontWeight: 800, marginBottom: '1rem' }}>
                TOP 5 MATCH SCORE COMPARISON
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {effectiveRanked.slice(0, 5).map((spot, idx) => (
                  <div key={spot.id}>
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
                        #{idx + 1} {spot.shortName}
                      </span>
                      <span style={{ color: idx === 0 ? '#f97316' : '#059669' }}>
                        {spot.matchScore}%
                      </span>
                    </div>
                    <div
                      style={{
                        height: '12px',
                        borderRadius: '999px',
                        background: '#f1f5f9',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${spot.matchScore}%`,
                          height: '100%',
                          background: idx === 0 ? '#f97316' : '#10b981',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* POSTMATCH CHART 2: Dynamic Cuisine & Craving Breakdown */}
            <div className="cm-card" style={{ padding: '1.5rem' }}>
              <h3 style={{ fontSize: '0.92rem', fontWeight: 800, marginBottom: '1rem' }}>
                CUISINE &amp; CRAVING BREAKDOWN
              </h3>
              {cuisineBreakdown.map((c) => (
                <div key={c.label} style={{ marginBottom: '0.75rem' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.84rem',
                      fontWeight: 700,
                      marginBottom: '0.25rem',
                    }}
                  >
                    <span>{c.label}</span>
                    <span style={{ color: '#059669' }}>{c.pct}%</span>
                  </div>
                  <div
                    style={{
                      height: '12px',
                      borderRadius: '999px',
                      background: '#ecfdf5',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${c.pct}%`,
                        height: '100%',
                        background: '#10b981',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* POSTMATCH CHART 3: Group Approval Donut + Individual Member Ratings */}
            <div className="cm-card" style={{ padding: '1.5rem' }}>
              <h3 style={{ fontSize: '0.92rem', fontWeight: 800, marginBottom: '1rem' }}>
                GROUP APPROVAL &amp; MEMBER RATINGS
              </h3>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  marginBottom: '1.15rem',
                  padding: '0.75rem',
                  borderRadius: '12px',
                  background: '#fffaf5',
                  border: '1px solid #fed7aa',
                }}
              >
                <div
                  style={{
                    width: '68px',
                    height: '68px',
                    borderRadius: '50%',
                    flexShrink: 0,
                    background: `conic-gradient(#10b981 0% ${approvalRatePct}%, #fecaca ${approvalRatePct}% 100%)`,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <div
                    style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '50%',
                      background: '#ffffff',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: '0.88rem',
                      fontWeight: 900,
                      color: '#0f172a',
                    }}
                  >
                    {approvalRatePct}%
                  </div>
                </div>
                <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                  <div style={{ fontWeight: 800, color: '#0f172a' }}>YES vs. NO Swipe Split</div>
                  <div>
                    {yesVoteCount} YES &bull; {noVoteCount} NO ({totalCastVotes || diningSpots.length}{' '}
                    rated)
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {members.map((m, idx) => {
                  const approvedCount = yesVoteCount > 0 ? yesVoteCount : 6;
                  const pct = Math.min(
                    100,
                    Math.round((approvedCount / diningSpots.length) * 100)
                  );
                  return (
                    <div key={`${m.name}-${idx}`}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '0.84rem',
                          fontWeight: 700,
                          marginBottom: '0.25rem',
                        }}
                      >
                        <span>@{m.name}</span>
                        <span style={{ color: '#f97316' }}>
                          {approvedCount}/{diningSpots.length} Approved
                        </span>
                      </div>
                      <div
                        style={{
                          height: '11px',
                          borderRadius: '999px',
                          background: '#f1f5f9',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${pct}%`,
                            height: '100%',
                            background: '#f97316',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* POSTMATCH CHART 4: Price vs. Match Value Scatter Plot (SVG) */}
            <div className="cm-card" style={{ padding: '1.5rem' }}>
              <h3 style={{ fontSize: '0.92rem', fontWeight: 800, marginBottom: '0.35rem' }}>
                PRICE VS. MATCH VALUE MATRIX
              </h3>
              <p style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '0.75rem' }}>
                Top-left dots offer highest match score at lowest cost
              </p>

              <svg
                viewBox="0 0 320 175"
                style={{
                  width: '100%',
                  height: '175px',
                  background: '#fffaf5',
                  borderRadius: '12px',
                  border: '1px solid #fed7aa',
                }}
              >
                <line x1="36" y1="15" x2="36" y2="145" stroke="#cbd5e1" strokeWidth="1.2" />
                <line x1="36" y1="145" x2="304" y2="145" stroke="#cbd5e1" strokeWidth="1.2" />
                <line
                  x1="36"
                  y1="80"
                  x2="304"
                  y2="80"
                  stroke="#e2e8f0"
                  strokeDasharray="3 3"
                />
                <text x="6" y="24" fontSize="9" fill="#64748b">
                  100%
                </text>
                <text x="10" y="145" fontSize="9" fill="#64748b">
                  40%
                </text>
                <text x="38" y="162" fontSize="9" fill="#64748b">
                  ₱150
                </text>
                <text x="272" y="162" fontSize="9" fill="#64748b">
                  ₱450
                </text>

                {effectiveRanked.slice(0, 6).map((spot, idx) => {
                  const price = Math.min(450, Math.max(150, Number(spot.avgPrice) || 250));
                  const score = Math.min(100, Math.max(40, Number(spot.matchScore) || 65));
                  const cx = 44 + ((price - 150) / 300) * 245;
                  const cy = 145 - ((score - 40) / 60) * 120;
                  return (
                    <g key={spot.id}>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={idx === 0 ? '7' : '5.5'}
                        fill={idx === 0 ? '#f97316' : '#10b981'}
                        stroke="#ffffff"
                        strokeWidth="1.5"
                      />
                      <text x={cx + 8} y={cy + 3} fontSize="8.5" fontWeight="700" fill="#334155">
                        #{idx + 1}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* POSTMATCH CHART 5: Consensus vs. Contention + AI Top Match Summary */}
            <div className="cm-card" style={{ padding: '1.5rem', gridColumn: '1 / -1' }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: '1.25rem',
                }}
              >
                <div>
                  <h3 style={{ fontSize: '0.92rem', fontWeight: 800, marginBottom: '0.65rem' }}>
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
                          {effectiveRanked[0]?.shortName || 'Mixed Temptation Chinese Restaurant'}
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
                      ? unanimousPicks.map((s) => s.shortName).join(' • ')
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
                      ? splitPicks.map((s) => `${s.shortName} (${s.matchScore}%)`).join(' • ')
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
                  Start Rating {diningSpots.length} Spots Now
                </button>
              )}
            </div>
          </div>
        )}
      </main>
    );
}