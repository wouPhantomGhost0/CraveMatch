import {Ban, MapPin, Play, Plus, Sparkles, Wallet, X} from 'lucide-react';

export default function MemberPreferencesForm({
    budget, onBudgetChange, foodInput, onFoodInputChange, onAddRestriction, quickRestrictions, 
    cannotEat, onRemoveRestriction, locationPref, onLocationChange, onSubmit, savingPrefs, 
    onSavePreferences, prefsSaved,
}) {
    return (
        <form onSubmit={onSubmit} className="cm-card" style={{ padding: '1.5rem' }}>
          {/* Preferred Budget */}
          <div style={{ marginBottom: '1.25rem' }}>
            <label className="field-label">
              <Wallet size={15} style={{ verticalAlign: 'middle', color: '#f97316' }} /> YOUR PREFERRED BUDGET
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                className="cm-input"
                style={{ paddingRight: '3.5rem' }}
                placeholder="0.00"
                value={budget}
                onChange={(e) => {
                  onBudgetChange(e.target.value);
                }}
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

          {/* Allergies */}
          <div style={{ marginBottom: '1.25rem' }}>
            <label className="field-label">
              <Ban size={15} style={{ verticalAlign: 'middle', color: '#dc2626' }} /> ALLERGIES
            </label>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.6rem' }}>
              <input
                type="text"
                className="cm-input"
                placeholder="shellfish, pork, gluten, etc."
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

            {/* Quick Tap Restriction Chips */}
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

          {/* Location */}
          <div style={{ marginBottom: '1.5rem' }}>
            <label className="field-label">
              <MapPin size={15} style={{ verticalAlign: 'middle', color: '#f97316' }} /> LOCATION
            </label>
            <input
              type="text"
              className="cm-input"
              placeholder="eg. Digos City, Davao City, etc."
              value={locationPref}
              onChange={(e) => onLocationChange(e.target.value)}
            />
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
    )
}