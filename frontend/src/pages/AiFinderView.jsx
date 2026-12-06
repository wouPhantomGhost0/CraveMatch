import {useState} from 'react';
import { searchAiFinder } from '../api';

export default function AiFinderView() {
    const [messages, setMessages] = useState([
        {
            role: 'assistant',
            text: 'Hi! Tell me your budget, what you enjoy, and anything you need to avoid.',
            restaurants: [],
        },
    ]);
    const [draft, setDraft] = useState('');
    const [sending, setSending] = useState(false);
    const [error, setError] = useState('');
    const [preferences, setPreferences] = useState({});

    const handleSubmit = async(event) => {
        event.preventDefault();

        const text = draft.trim();
        if(!text || sending) return;

        setMessages((previous) => [...previous, {role: 'user', text, restaurants: []}]);
        setDraft('');
        setError('');
        setSending(true);

        try{
            const result = await searchAiFinder(text, preferences);
            setPreferences(result.preferences);
            setMessages((previous) => [
                ...previous,
                {
                    role: 'assistant',
                    text: result.reply,
                    restaurants: Array.isArray(result.restaurants) ? result.restaurants : [],
                },
            ]);
        } catch (requestError) {
            setError(
                requestError instanceof Error
                    ? requestError.message
                    : 'Could not search restaurants.'
            );
        } finally {
            setSending(false);
        }
    };


    return (
        <main className="page-container">
            <div style={{maxWidth: '760px', margin: '0 auto'}}>
                <h1 className="page-title" style={{marginBottom: '0.5rem'}}>
                    AI FINDER
                </h1>

                <p
                 style={{
                    textAlign: 'center',
                    color: 'var(--text-muted)',
                    marginBottom: '1.5rem',
                 }}
                 >
                    Find a restaurant for yourself. No lobby or voting needed.
                 </p>

                 <section
                  className="cm-card"
                  aria-label="AI restaurant finder Chat"
                  style={{
                    padding: '1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1rem',
                  }}
                  >
                    <div
                     aria-live="polite"
                     style={{
                        minHeight: '300px',
                        maxHeight: '560px',
                        overflowY: 'auto',
                        padding: '1rem',
                        background: 'var(--surface-soft)',
                        borderRadius: '12px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.75rem',
                     }}
                     >
                     {messages.map((item, index)=>(
                        <div
                         key={`${item.role}-${index}`}
                         style={{
                            alignSelf: item.role === 'user' ? 'flex-end' : 'flex-start',
                            maxWidth: '90%',
                            padding: '0.85rem 1rem',
                            background: item.role === 'user' ? '#fff0e3' : '#ffffff',
                            border: '1px solid var(--border-subtle)',
                            borderRadius: '12px',
                            color: 'var(--text-body)',
                            lineHeight: 1.5,
                         }}
                         >
                            <p>{item.text}</p>

                            {item.restaurants.map((restaurant) => (
                                <article
                                key={restaurant.id}
                                style={{
                                  marginTop: '0.75rem',
                                  padding: '0.75rem',
                                  background: 'var(--surface-soft)',
                                 borderRadius: '10px',
                            }}
                              >
                                <h2 style={{ fontSize: '1rem', marginBottom: '0.25rem' }}>
                                  {restaurant.shortName || restaurant.name}
                                </h2>
                                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                {restaurant.location} · {restaurant.priceRange}
                                </p>
                                <p style={{ fontSize: '0.9rem', marginTop: '0.35rem' }}>
                                  {restaurant.about}
                                </p>
                              </article>
                            ))}                            
                        </div>
                     ))}

                     {sending && <p style={{ color: 'var(--text-muted)' }}>Searching restaurants...</p>}
                    </div>

                    {error && <div className="error-banner">{error}</div>}

                    <form
                      onSubmit={handleSubmit}
                      style={{ display: 'flex', gap: '0.65rem', alignItems: 'stretch' }}
                      >
                        <textarea
                          className="cm-input"
                          aria-label="Describe your restaurant preferences"
                          placeholder="For example: Somewhere in Digos under ₱250, and no shellfish..."
                          rows={2}
                          value={draft}
                          onChange={(event) => setDraft(event.target.value)}
                          disabled={sending}
                          style={{ height: 'auto', padding: '0.75rem', resize: 'vertical' }}
                        />
                        <button
                          type="submit"
                          className="cm-btn-orange"
                          disabled={sending || !draft.trim()}
                         >
                          {sending ? 'SEARCHING...' : 'SEND'}
                        </button>
                  </form>
                </section>

                <p
                  style={{
                    textAlign: 'center',
                    color: 'var(--text-muted)',
                    fontSize: '0.8rem',
                    marginTop: '0.75rem',
                  }}
                >
                  Restaurant ingredient information may be incomplete. Check with the restaurant about
                  allergies.
                </p>
              </div>
            </main>
  );
}