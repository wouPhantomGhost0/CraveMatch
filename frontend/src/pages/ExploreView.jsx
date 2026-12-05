import { useState } from 'react';
import { MapPin, Wallet, UtensilsCrossed, Ban } from 'lucide-react';
import {
  FEATURED_SPOTS,
  LOCATION_OPTIONS,
  evaluateFourFactors,
} from '../shared/appData';

export default function ExploreView({ selectedSpot, onSelectSpot, onStartLobby }) {
  // The 4 Deciding Factors
  const [locationFilter, setLocationFilter] = useState('All Locations');
  const [maxBudget, setMaxBudget] = useState('');
  const [wantsToTry, setWantsToTry] = useState('');
  const [limitations, setLimitations] = useState('');

  const filteredSpots = FEATURED_SPOTS.filter(
    (spot) =>
      evaluateFourFactors(spot, {
        location: locationFilter,
        maxBudget,
        wantsToTry,
        limitations,
      }).matches
  );

  const activeSpot =
    filteredSpots.find((s) => s.id === selectedSpot?.id) || filteredSpots[0] || null;

  return (
    <main className="page-container">
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '280px 1fr',
          gap: '1.75rem',
          alignItems: 'start',
        }}
      >
        {/* Left Matching Spots Sidebar */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h3
            style={{
              fontSize: '0.95rem',
              fontWeight: 800,
              letterSpacing: '0.08em',
              color: '#0f172a',
            }}
          >
            MATCHING SPOTS ({filteredSpots.length})
          </h3>

          {filteredSpots.length === 0 ? (
            <div
              className="cm-card"
              style={{ padding: '1rem', fontSize: '0.85rem', color: '#64748b' }}
            >
              No restaurants match all 4 filters. Try increasing your budget or clearing a limitation.
            </div>
          ) : (
            filteredSpots.map((spot) => (
              <div
                key={spot.id}
                className="featured-card"
                style={{
                  outline: activeSpot?.id === spot.id ? '3px solid #f97316' : 'none',
                }}
                onClick={() => onSelectSpot(spot)}
              >
                <img src={spot.image} alt={spot.name} />
                <div className="featured-overlay">
                  <h4>{spot.name}</h4>
                  <span>{spot.priceRange}</span>
                </div>
              </div>
            ))
          )}
        </aside>

        {/* Right Explore 4-Factor Filter & Map */}
        <section className="cm-card" style={{ padding: '1.75rem' }}>
          <h1 className="page-title" style={{ marginBottom: '0.35rem' }}>
            EXPLORE BY 4 DECIDING FACTORS
          </h1>
          <p style={{ textAlign: 'center', fontSize: '0.85rem', color: '#64748b', marginBottom: '1.25rem' }}>
            Filter restaurants by Location, Budget, Foods/Drinks You Want to Try, and Limitations
          </p>

          {/* 4 Deciding Factors Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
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
                <MapPin size={13} style={{ verticalAlign: 'middle', color: '#f97316' }} /> 1. LOCATION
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
                <Wallet size={13} style={{ verticalAlign: 'middle', color: '#f97316' }} /> 2. MAX BUDGET (₱)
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
                <UtensilsCrossed size={13} style={{ verticalAlign: 'middle', color: '#16a34a' }} /> 3. WANT TO TRY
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
                <Ban size={13} style={{ verticalAlign: 'middle', color: '#dc2626' }} /> 4. AVOID / LIMITATIONS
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
              title="Digos and Davao Restaurants Map"
              width="100%"
              height="300"
              style={{ border: 0, display: 'block' }}
              loading="lazy"
              src="https://www.openstreetmap.org/export/embed.html?bbox=125.30%2C6.70%2C125.68%2C7.12&layer=mapnik&marker=6.7497%2C125.3572"
            />
          </div>

          {activeSpot && (
            <div
              style={{
                marginTop: '1.25rem',
                padding: '1.1rem 1.25rem',
                borderRadius: '14px',
                background: '#fff7ed',
                border: '1px solid #fed7aa',
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '1rem',
              }}
            >
              <div>
                <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0f172a' }}>
                  {activeSpot.name}
                </div>
                <div style={{ fontSize: '0.86rem', color: '#475569', marginTop: '0.2rem' }}>
                  <MapPin size={14} style={{ verticalAlign: 'middle', color: '#f97316' }} />{' '}
                  {activeSpot.location} &bull; <strong>{activeSpot.priceRange}</strong>
                </div>
                <p style={{ fontSize: '0.84rem', color: '#64748b', marginTop: '0.35rem' }}>
                  {activeSpot.about}
                </p>
              </div>
              <button type="button" className="cm-btn-orange" onClick={onStartLobby}>
                Start Lobby for Here
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}