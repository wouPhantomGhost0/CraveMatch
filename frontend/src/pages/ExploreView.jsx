import { useEffect, useMemo, useState } from 'react';
import {
  MapPin,
  Wallet,
  UtensilsCrossed,
  Ban,
  Star,
  RotateCcw,
  ExternalLink,
  Plus,
  Shuffle,
} from 'lucide-react';
import {
  FEATURED_SPOTS,
  LOCATION_OPTIONS,
  evaluateFourFactors,
} from '../shared/appData';
import { useDiningSpots } from '../roomLobby/useDiningSpots';

const CITY_COORDS = {
  'digos city': { lat: 6.7497, lon: 125.3572 },
  'davao city': { lat: 7.0731, lon: 125.6128 },
  'santa cruz': { lat: 6.8358, lon: 125.4144 },
  'sta. cruz': { lat: 6.8358, lon: 125.4144 },
  bansalan: { lat: 6.7875, lon: 125.2147 },
};

function getSpotCoords(spot) {
  if (spot?.lat && spot?.lon) {
    return { lat: Number(spot.lat), lon: Number(spot.lon) };
  }
  const locText = `${spot?.city || ''} ${spot?.location || ''} ${spot?.name || ''}`.toLowerCase();
  for (const [key, coords] of Object.entries(CITY_COORDS)) {
    if (locText.includes(key)) return coords;
  }
  return CITY_COORDS['digos city'];
}

export default function ExploreView({ selectedSpot, onSelectSpot, onStartLobby }) {
  // Fetch live restaurants from backend (/api/restaurants) with FEATURED_SPOTS fallback
  const [liveSpots] = useDiningSpots(FEATURED_SPOTS);

  // The 4 Deciding Factors
  const [locationFilter, setLocationFilter] = useState('All Locations');
  const [maxBudget, setMaxBudget] = useState('');
  const [wantsToTry, setWantsToTry] = useState('');
  const [limitations, setLimitations] = useState('');

  // Incrementing this shuffles the 5 displayed spots on demand
  const [shuffleSeed, setShuffleSeed] = useState(0);

  // Merge live spots with FEATURED_SPOTS (deduplicated by name)
  const allSpots = useMemo(() => {
    const seen = new Set();
    const merged = [];
    for (const item of [...FEATURED_SPOTS, ...(liveSpots || [])]) {
      const key = String(item.shortName || item.name || '')
        .toLowerCase()
        .trim();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      merged.push(item);
    }
    return merged;
  }, [liveSpots]);

  // If user navigated from a Home Featured card, auto-select it
  useEffect(() => {
    if (selectedSpot && onSelectSpot) {
      onSelectSpot(selectedSpot);
    }
  }, [selectedSpot, onSelectSpot]);

  // Filter across the full pool, sort by popularity (or shuffle), and take top 5
  const filteredSpots = useMemo(() => {
    const matches = allSpots.filter(
      (spot) =>
        evaluateFourFactors(spot, {
          location: locationFilter,
          maxBudget,
          wantsToTry,
          limitations,
        }).matches
    );

    let ordered;
    if (shuffleSeed === 0) {
      // Default: Most popular (highest rating first, with curated featured spots boosted)
      ordered = [...matches].sort((a, b) => {
        const ratingDiff = (Number(b.rating) || 4.4) - (Number(a.rating) || 4.4);
        if (Math.abs(ratingDiff) > 0.05) return ratingDiff;
        const aFeatured = a.tag === 'FEATURED' ? 1 : 0;
        const bFeatured = b.tag === 'FEATURED' ? 1 : 0;
        return bFeatured - aFeatured;
      });
    } else {
      // Randomized Fisher-Yates shuffle when user clicks Shuffle
      ordered = [...matches];
      for (let i = ordered.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
      }
    }

    const topFive = ordered.slice(0, 5);

    // Ensure a spot clicked directly from Home stays visible in the 5-card list
    if (selectedSpot) {
      const matchedSelected = matches.find(
        (s) =>
          s.id === selectedSpot.id ||
          String(s.name).toLowerCase() === String(selectedSpot.name || '').toLowerCase()
      );
      if (matchedSelected && !topFive.some((s) => s.id === matchedSelected.id)) {
        return [matchedSelected, ...topFive.slice(0, 4)];
      }
    }

    return topFive;
  }, [allSpots, locationFilter, maxBudget, wantsToTry, limitations, shuffleSeed, selectedSpot]);

  const activeSpot =
    filteredSpots.find(
      (s) =>
        s.id === selectedSpot?.id ||
        String(s.name).toLowerCase() === String(selectedSpot?.name || '').toLowerCase()
    ) ||
    filteredSpots[0] ||
    null;

  const hasActiveFilters =
    locationFilter !== 'All Locations' ||
    Boolean(maxBudget.trim()) ||
    Boolean(wantsToTry.trim()) ||
    Boolean(limitations.trim());

  const handleResetFilters = () => {
    setLocationFilter('All Locations');
    setMaxBudget('');
    setWantsToTry('');
    setLimitations('');
    setShuffleSeed(0);
  };

  // Dynamic map coordinates synced to the active restaurant or selected city
  const mapCoords = useMemo(() => {
    if (activeSpot) return getSpotCoords(activeSpot);
    if (locationFilter !== 'All Locations') {
      return getSpotCoords({ location: locationFilter });
    }
    return { lat: 6.89, lon: 125.48 };
  }, [activeSpot, locationFilter]);

  const mapDelta = activeSpot ? 0.045 : 0.22;
  const mapEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${(
    mapCoords.lon - mapDelta
  ).toFixed(4)}%2C${(mapCoords.lat - mapDelta).toFixed(4)}%2C${(
    mapCoords.lon + mapDelta
  ).toFixed(4)}%2C${(mapCoords.lat + mapDelta).toFixed(4)}&layer=mapnik&marker=${mapCoords.lat.toFixed(
    4
  )}%2C${mapCoords.lon.toFixed(4)}`;

  const googleMapsSearchUrl = activeSpot
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${activeSpot.name} ${activeSpot.location || ''}`
      )}`
    : null;

  const activeAllergens =
    activeSpot?.allergensAndIngredients || activeSpot?.contains || activeSpot?.allergens || [];
  const activeMenuTags = activeSpot?.menuItems || activeSpot?.menuTags || [];

  return (
    <main className="page-container">
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: '1.75rem',
          alignItems: 'start',
        }}
      >
        {/* Left Top 5 Matching Spots Sidebar */}
        <aside
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.85rem',
            maxWidth: '340px',
            width: '100%',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <h3
              style={{
                fontSize: '0.92rem',
                fontWeight: 800,
                letterSpacing: '0.08em',
                color: '#0f172a',
                margin: 0,
              }}
            >
              {shuffleSeed === 0 ? 'POPULAR' : 'DISCOVER'} SPOTS ({filteredSpots.length})
            </h3>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <button
                type="button"
                onClick={() => setShuffleSeed((s) => s + 1)}
                title="Shuffle 5 different spots"
                style={{
                  background: '#fff7ed',
                  border: '1px solid #fed7aa',
                  borderRadius: '8px',
                  padding: '0.25rem 0.55rem',
                  color: '#ea580c',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                }}
              >
                <Shuffle size={12} /> Shuffle
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#64748b',
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.2rem',
                  }}
                >
                  <RotateCcw size={12} /> Reset
                </button>
              )}
            </div>
          </div>

          {filteredSpots.length === 0 ? (
            <div
              className="cm-card"
              style={{ padding: '1.15rem', fontSize: '0.86rem', color: '#64748b' }}
            >
              <p style={{ marginBottom: '0.75rem' }}>
                No restaurants match all 4 filters. Try increasing your budget or clearing a
                limitation.
              </p>
              <button
                type="button"
                className="cm-btn-outline"
                style={{ width: '100%', height: '38px' }}
                onClick={handleResetFilters}
              >
                <RotateCcw size={14} /> Clear All Filters
              </button>
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.85rem',
              }}
            >
              {filteredSpots.map((spot) => {
                const isSelected = activeSpot?.id === spot.id;
                return (
                  <div
                    key={spot.id}
                    className="featured-card"
                    style={{
                      outline: isSelected ? '3px solid #f97316' : 'none',
                      transform: isSelected ? 'translateY(-1px)' : 'none',
                      transition: 'outline 0.15s, transform 0.15s',
                    }}
                    onClick={() => onSelectSpot && onSelectSpot(spot)}
                  >
                    <img src={spot.image} alt={spot.name} />
                    <div className="featured-overlay">
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '0.4rem',
                        }}
                      >
                        <h4 style={{ margin: 0 }}>{spot.name}</h4>
                        {spot.rating && (
                          <span
                            style={{
                              fontSize: '0.75rem',
                              fontWeight: 800,
                              color: '#fbbf24',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            ★ {spot.rating}
                          </span>
                        )}
                      </div>
                      <span>
                        {spot.priceRange} {spot.cuisine ? `· ${spot.cuisine}` : ''}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </aside>

        {/* Right Explore 4-Factor Filter & Map */}
        <section className="cm-card" style={{ padding: '1.75rem', gridColumn: 'span 2' }}>
          <h1 className="page-title" style={{ marginBottom: '0.35rem' }}>
            EXPLORE BY 4 DECIDING FACTORS
          </h1>
          <p
            style={{
              textAlign: 'center',
              fontSize: '0.86rem',
              color: '#64748b',
              marginBottom: '1.25rem',
            }}
          >
            Filter restaurants by Location, Budget, Foods/Drinks You Want to Try, and Limitations
          </p>

          {/* 4 Deciding Factors Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '0.85rem',
              marginBottom: '1.25rem',
              padding: '1rem',
              borderRadius: '14px',
              background: '#fffaf5',
              border: '1.5px solid #fed7aa',
            }}
          >
            {/* 1. Location */}
            <div>
              <label className="field-label">
                <MapPin size={13} style={{ verticalAlign: 'middle', color: '#f97316' }} /> 1.
                LOCATION
              </label>
              <select
                className="cm-input"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
              >
                {LOCATION_OPTIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            {/* 2. Budget */}
            <div>
              <label className="field-label">
                <Wallet size={13} style={{ verticalAlign: 'middle', color: '#f97316' }} /> 2. MAX
                BUDGET (₱)
              </label>
              <input
                type="number"
                min="50"
                step="50"
                className="cm-input"
                placeholder="e.g. 250"
                value={maxBudget}
                onChange={(e) => setMaxBudget(e.target.value)}
              />
            </div>

            {/* 3. Foods & Drinks Member Wants to Try */}
            <div>
              <label className="field-label">
                <UtensilsCrossed
                  size={13}
                  style={{ verticalAlign: 'middle', color: '#16a34a' }}
                />{' '}
                3. WANT TO TRY
              </label>
              <input
                type="text"
                className="cm-input"
                placeholder="e.g. ramen, coffee, chicken"
                value={wantsToTry}
                onChange={(e) => setWantsToTry(e.target.value)}
              />
            </div>

            {/* 4. Foods & Drinks Member Does NOT Want to Try (Limitations) */}
            <div>
              <label className="field-label">
                <Ban size={13} style={{ verticalAlign: 'middle', color: '#dc2626' }} /> 4. AVOID /
                LIMITATIONS
              </label>
              <input
                type="text"
                className="cm-input"
                placeholder="e.g. shrimp, pork, dairy"
                value={limitations}
                onChange={(e) => setLimitations(e.target.value)}
              />
            </div>
          </div>

          {/* Interactive Map Frame */}
          <div
            style={{
              borderRadius: '14px',
              overflow: 'hidden',
              border: '1.5px solid #fed7aa',
              background: '#fffaf5',
            }}
          >
            <iframe
              key={mapEmbedUrl}
              title={activeSpot ? `${activeSpot.name} Map` : 'Davao del Sur Restaurants Map'}
              width="100%"
              height="310"
              style={{ border: 0, display: 'block' }}
              loading="lazy"
              src={mapEmbedUrl}
            />
          </div>

          {/* Selected Restaurant Spotlight Card */}
          {activeSpot && (
            <div
              style={{
                marginTop: '1.25rem',
                padding: '1.2rem 1.35rem',
                borderRadius: '14px',
                background: '#fff7ed',
                border: '1.5px solid #fed7aa',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '1.1rem',
              }}
            >
              <div style={{ flex: 1, minWidth: '240px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    flexWrap: 'wrap',
                    marginBottom: '0.25rem',
                  }}
                >
                  <span style={{ fontWeight: 900, fontSize: '1.1rem', color: '#0f172a' }}>
                    {activeSpot.name}
                  </span>
                  {activeSpot.cuisine && (
                    <span
                      style={{
                        fontSize: '0.74rem',
                        fontWeight: 800,
                        padding: '0.2rem 0.55rem',
                        borderRadius: '999px',
                        background: '#ffffff',
                        border: '1px solid #fed7aa',
                        color: '#ea580c',
                      }}
                    >
                      {activeSpot.cuisine}
                    </span>
                  )}
                  {activeSpot.rating && (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.2rem',
                        fontSize: '0.82rem',
                        fontWeight: 800,
                        color: '#d97706',
                      }}
                    >
                      <Star size={14} fill="#f59e0b" color="#f59e0b" />
                      {activeSpot.rating}
                    </span>
                  )}
                </div>

                <div style={{ fontSize: '0.86rem', color: '#475569', marginTop: '0.2rem' }}>
                  <MapPin size={14} style={{ verticalAlign: 'middle', color: '#f97316' }} />{' '}
                  {activeSpot.location} &bull; <strong>{activeSpot.priceRange}</strong>
                  {activeSpot.distance ? ` · ${activeSpot.distance}` : ''}
                </div>

                <p
                  style={{
                    fontSize: '0.86rem',
                    color: '#475569',
                    marginTop: '0.45rem',
                    lineHeight: 1.5,
                  }}
                >
                  {activeSpot.about}
                </p>

                {/* Menu Tags & Allergen Transparency Pills */}
                {(activeMenuTags.length > 0 || activeAllergens.length > 0) && (
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '0.35rem',
                      marginTop: '0.65rem',
                    }}
                  >
                    {activeMenuTags.slice(0, 5).map((tag) => (
                      <span
                        key={tag}
                        style={{
                          fontSize: '0.73rem',
                          fontWeight: 700,
                          padding: '0.18rem 0.55rem',
                          borderRadius: '6px',
                          background: '#ecfdf5',
                          color: '#047857',
                        }}
                      >
                        {tag}
                      </span>
                    ))}
                    {activeAllergens.slice(0, 4).map((item) => (
                      <span
                        key={item}
                        style={{
                          fontSize: '0.73rem',
                          fontWeight: 700,
                          padding: '0.18rem 0.55rem',
                          borderRadius: '6px',
                          background: '#fef2f2',
                          color: '#b91c1c',
                        }}
                      >
                        Contains: {item}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.55rem',
                  minWidth: '185px',
                }}
              >
                <button
                  type="button"
                  className="cm-btn-orange"
                  style={{ height: '42px' }}
                  onClick={onStartLobby}
                >
                  <Plus size={16} />
                  Start Lobby for Here
                </button>
                {googleMapsSearchUrl && (
                  <a
                    href={googleMapsSearchUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="cm-btn-outline"
                    style={{
                      height: '38px',
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.35rem',
                      fontSize: '0.82rem',
                    }}
                  >
                    <ExternalLink size={14} />
                    Open in Maps
                  </a>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}