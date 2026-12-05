import { useState } from 'react';
import { Ban, Heart, MapPin, Play, Plus, Search, Sparkles, Wallet, X } from 'lucide-react';

const QUICK_LOCATIONS = ['Digos City', 'Davao City', 'Santa Cruz', 'Bansalan'];

export default function MemberPreferencesForm({
  budget,
  onBudgetChange,
  wantInput,
  onWantInputChange,
  onAddWant,
  quickWants,
  wantsToTry,
  onRemoveWant,
  foodInput,
  onFoodInputChange,
  onAddRestriction,
  quickRestrictions,
  cannotEat,
  onRemoveRestriction,
  locationPref,
  onLocationChange,
  onSubmit,
  savingPrefs,
  onSavePreferences,
  prefsSaved,
}) {
  const [locationInput, setLocationInput] = useState('');

  const selectedLocations = String(locationPref || '')
    .split(',')
    .map((loc) => loc.trim())
    .filter(Boolean);

  const handleAddLocation = (rawCity) => {
    const cleaned = String(rawCity || '').trim();
    if (!cleaned) return;

    const alreadyAdded = selectedLocations.some(
      (loc) => loc.toLowerCase() === cleaned.toLowerCase()
    );
    if (!alreadyAdded) {
      const updated = [...selectedLocations, cleaned];
      onLocationChange(updated.join(', '));
    }
    setLocationInput('');
  };

  const handleRemoveLocation = (cityToRemove) => {
    const updated = selectedLocations.filter(
      (loc) => loc.toLowerCase() !== cityToRemove.toLowerCase()
    );
    onLocationChange(updated.join(', '));
  };

  return (
    <form onSubmit={onSubmit} className="cm-card" style={{ padding: '1.5rem' }}>
      {/* 1. Location */}
      <div style={{ marginBottom: '1.25rem' }}>
        <label className="field-label">
          <MapPin size={15} style={{ verticalAlign: 'middle', color: '#f97316' }} /> 1. LOCATION
        </label>

        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.6rem' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <input
              type="text"
              className="cm-input"
              style={{ paddingRight: '2.4rem' }}
              placeholder="eg. Digos City, Davao City..."
              value={locationInput}
              onChange={(e) => setLocationInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddLocation(locationInput);
                }
              }}
            />
            <Search
              size={16}
              style={{
                position: 'absolute',
                right: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#64748b',
                pointerEvents: 'none',
              }}
            />
          </div>
          <button
            type="button"
            className="cm-btn-dark"
            onClick={() => handleAddLocation(locationInput)}
          >
            <Plus size={16} /> ADD
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.65rem' }}>
          {QUICK_LOCATIONS.map((city) => {
            const active = selectedLocations.some(
              (loc) => loc.toLowerCase() === city.toLowerCase()
            );
            return (
              <button
                key={city}
                type="button"
                onClick={() => (active ? handleRemoveLocation(city) : handleAddLocation(city))}
                style={{
                  height: '28px',
                  padding: '0 0.65rem',
                  borderRadius: '8px',
                  border: active ? '1.5px solid #fdba74' : '1.5px solid #e2e8f0',
                  background: active ? '#fff7ed' : '#ffffff',
                  color: active ? '#ea580c' : '#64748b',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {active ? `✓ ${city}` : `+ ${city}`}
              </button>
            );
          })}
        </div>

        {selectedLocations.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
            {selectedLocations.map((city) => (
              <span
                key={city}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  background: '#ffedd5',
                  color: '#c2410c',
                  padding: '0.2rem 0.6rem',
                  borderRadius: '8px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                }}
              >
                {city}
                <button
                  type="button"
                  onClick={() => handleRemoveLocation(city)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#c2410c',
                    cursor: 'pointer',
                    display: 'flex',
                  }}
                >
                  <X size={13} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* 2. Preferred Budget */}
      <div style={{ marginBottom: '1.25rem' }}>
        <label className="field-label">
          <Wallet size={15} style={{ verticalAlign: 'middle', color: '#f97316' }} /> 2. YOUR
          PREFERRED BUDGET
        </label>
        <div style={{ position: 'relative' }}>
          <input
            type="text"
            className="cm-input"
            style={{ paddingRight: '3.5rem' }}
            placeholder="0.00"
            value={budget}
            onChange={(e) => onBudgetChange(e.target.value)}
          />
          <span
            style={{
              position: 'absolute',
              right: '14px',
              top: '50%',
              transform: 'translateY(-50%)',
              fontWeight: 800,
              fontSize: '0.85rem',
              color: '#64748b',
            }}
          >
            PHP
          </span>
        </div>
      </div>

      {/* 3. Foods & Drinks You Want to Try */}
      <div style={{ marginBottom: '1.25rem' }}>
        <label className="field-label">
          <Heart size={15} style={{ verticalAlign: 'middle', color: '#059669' }} /> 3. FOODS &amp;
          DRINKS YOU WANT TO TRY
        </label>
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.6rem' }}>
          <input
            type="text"
            className="cm-input"
            placeholder="ramen, chicken, coffee, milktea, pizza..."
            value={wantInput}
            onChange={(e) => onWantInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                onAddWant(wantInput);
              }
            }}
          />
          <button
            type="button"
            className="cm-btn-dark"
            onClick={() => onAddWant(wantInput)}
          >
            <Plus size={16} /> ADD
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.65rem' }}>
          {quickWants.map((item) => {
            const active = wantsToTry.some((x) => x.toLowerCase() === item.toLowerCase());
            return (
              <button
                key={item}
                type="button"
                onClick={() => (active ? onRemoveWant(item) : onAddWant(item))}
                style={{
                  height: '28px',
                  padding: '0 0.65rem',
                  borderRadius: '8px',
                  border: active ? '1.5px solid #6ee7b7' : '1.5px solid #e2e8f0',
                  background: active ? '#ecfdf5' : '#ffffff',
                  color: active ? '#059669' : '#64748b',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {active ? `✓ ${item}` : `+ ${item}`}
              </button>
            );
          })}
        </div>

        {wantsToTry.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
            {wantsToTry.map((item) => (
              <span
                key={item}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  background: '#d1fae5',
                  color: '#065f46',
                  padding: '0.2rem 0.6rem',
                  borderRadius: '8px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                }}
              >
                {item}
                <button
                  type="button"
                  onClick={() => onRemoveWant(item)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#065f46',
                    cursor: 'pointer',
                    display: 'flex',
                  }}
                >
                  <X size={13} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* 4. Allergies & Limitations */}
      <div style={{ marginBottom: '1.5rem' }}>
        <label className="field-label">
          <Ban size={15} style={{ verticalAlign: 'middle', color: '#dc2626' }} /> 4. ALLERGIES &amp;
          LIMITATIONS (AVOID)
        </label>
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.6rem' }}>
          <input
            type="text"
            className="cm-input"
            placeholder="shellfish, pork, gluten, spicy, etc."
            value={foodInput}
            onChange={(e) => onFoodInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                onAddRestriction(foodInput);
              }
            }}
          />
          <button
            type="button"
            className="cm-btn-dark"
            onClick={() => onAddRestriction(foodInput)}
          >
            <Plus size={16} /> ADD
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.65rem' }}>
          {quickRestrictions.map((item) => {
            const active = cannotEat.some((x) => x.toLowerCase() === item.toLowerCase());
            return (
              <button
                key={item}
                type="button"
                onClick={() => (active ? onRemoveRestriction(item) : onAddRestriction(item))}
                style={{
                  height: '28px',
                  padding: '0 0.65rem',
                  borderRadius: '8px',
                  border: active ? '1.5px solid #fca5a5' : '1.5px solid #e2e8f0',
                  background: active ? '#fef2f2' : '#ffffff',
                  color: active ? '#dc2626' : '#64748b',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {active ? `✓ ${item}` : `+ ${item}`}
              </button>
            );
          })}
        </div>

        {cannotEat.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
            {cannotEat.map((item) => (
              <span
                key={item}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  background: '#fee2e2',
                  color: '#b91c1c',
                  padding: '0.2rem 0.6rem',
                  borderRadius: '8px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                }}
              >
                {item}
                <button
                  type="button"
                  onClick={() => onRemoveRestriction(item)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#b91c1c',
                    cursor: 'pointer',
                    display: 'flex',
                  }}
                >
                  <X size={13} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
        <button
          type="submit"
          disabled={savingPrefs}
          className="cm-btn-orange"
          style={{ width: '100%' }}
        >
          <Play size={17} />
          {savingPrefs ? 'SAVING...' : 'SAVE & START MATCHING'}
        </button>

        <button
          type="button"
          onClick={onSavePreferences}
          className="cm-btn-outline"
          style={{
            width: '100%',
            borderColor: prefsSaved ? '#059669' : undefined,
            color: prefsSaved ? '#059669' : undefined,
          }}
        >
          <Sparkles size={16} />
          {prefsSaved ? 'PREFERENCES SAVED!' : 'SAVE PREFERENCES ONLY'}
        </button>
      </div>
    </form>
  );
}