CraveMatch — Group Dining Preference Matcher

CraveMatch helps groups quickly decide where to eat by combining budget limits, location radius, dietary restrictions, and swipe-based restaurant voting into an AI-assisted consensus recommendation.

Features
- **User Authentication:** Log in or sign up to create and join group dining sessions.
- **Group Session Lobby:** Hosts can start a room with custom budget, distance radius, and dietary filters, generating a shareable room code for friends to join
- **Interactive Swipe Deck:** Participants swipe right or left on nearby restaurants filtered to fit the group's constraints.
- **Consensus & Insights Engine:** Calculates group dietary overlap and scores restaurants to surface the top 3 optimal matches with an AI-generated explanation.

 Tech Stack
- **Frontend:** React, Vite, Lucide React Icons
- **Backend:** Node.js, Express
- **Database:** MongoDB / Mongoose

## Login Session Configuration

Successful logins use a signed, HTTP-only cookie so the app can restore the user
and their last screen after a refresh. In production, set `SESSION_SECRET` to a
private, stable value and `FRONTEND_ORIGIN` to the frontend origin (multiple
comma-separated origins are supported). Keep `SESSION_SECRET` out of source
control. In local development, the session secret is temporary and restarting
the backend signs the user out.


## Performance Testing & Optimization
Load and stress testing was performed using Grafana k6 against \GET /api/restaurants\.
- **Test Plan:** [docs/test-plan.md](docs/test-plan.md)
- **Performance Analysis & Optimization Report:** [docs/performance-analysis.md](docs/performance-analysis.md)
- **k6 Script & Raw Outputs:** [tests/performance/performance-test.js](tests/performance/performance-test.js)
- **Key Result (20 VUs, 60s):** Reduced \p95\ latency by **74.03%** (\75.40 ms\ ? \19.58 ms\) and \max\ latency by **77.28%** (\231.19 ms\ ? \52.52 ms\) with **0.00%** errors via a 5-minute TTL cache, in-flight request coalescing, and startup pre-warming.

