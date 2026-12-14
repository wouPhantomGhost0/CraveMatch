// backend/aiService.js
require('dotenv').config();
const { GoogleGenAI } = require('@google/genai');

// Key goes in backend/.env as GEMINI_API_KEY=... (never commit that file)
// Model is configurable: set GEMINI_MODEL in .env if the default is retired.
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

let client = null;
function getClient() {
  if (!process.env.GEMINI_API_KEY) return null;
  if (!client) client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
}

function parseDiningRequestResponse(responseText) {
  let parsed;
  try {
    parsed = JSON.parse((responseText || '').trim());
  } catch {
    throw new Error('Gemini returned invalid preference JSON.');
  }

  if (
    !parsed ||
    typeof parsed !== 'object' ||
    Array.isArray(parsed) ||
    !['dining', 'greeting', 'out_of_scope'].includes(parsed.intent)
  ) {
    throw new Error('Gemini returned invalid preference data.');
  }

  const cleanList = (items) =>
    Array.isArray(items)
      ? items
          .filter((item) => typeof item === 'string')
          .map((item) => item.trim())
          .filter(Boolean)
      : [];

  const budget = Number(parsed.maxBudget);

  return {
    intent: parsed.intent,
    preferences: {
      location: typeof parsed.location === 'string' ? parsed.location.trim() : '',
      maxBudget: Number.isFinite(budget) && budget > 0 ? budget : null,
      wants: cleanList(parsed.wants),
      avoids: cleanList(parsed.avoids),
    },
  };
}

async function interpretDiningRequest(message, previousPreferences = {}){
  const ai = getClient();
  if(!ai){
    throw new Error('Gemini is not configured. Set GEMINI_API_KEY in backend/.env.');
  }

  const prompt =
    'Classify the latest user message with exactly one intent: "dining", "greeting", or "out_of_scope". ' +
    'Use "dining" when the user asks for restaurant recommendations or search, gives or changes search ' +
    'preferences (such as location, budget, cuisine, or dietary restrictions), or follows up on an existing search. ' +
    'Use "greeting" for conversational greetings, small talk, or polite pleasantries, including varied natural ' +
    'phrasing such as asking how you are or what is up. If a greeting also includes a restaurant request, use "dining". ' +
    'Use "out_of_scope" for unrelated questions such as general knowledge, biographies, coding, or recipes ' +
    '(for example, "Who is Pablo Picasso?"). Do not turn unrelated questions into restaurant preferences. ' +
    'For "greeting" or "out_of_scope", leave the preference fields empty. For "dining", update the restaurant preferences. ' +
    'For "dining" requests only, treat the previous preferences as the current state and return the complete updated state. ' +
    'Preserve previous values not mentioned in the latest message. Add items when the user says "also". ' +
    'Replace a preference when the user says "instead". Clear a preference only when the user explicitly removes it. ' +
    'Return only valid JSON with exactly these keys: ' +
    '{"intent":"dining","location":"","maxBudget":null,"wants":[],"avoids":[]}.\n' +
    'Use an empty string, null, or an empty array when a preference is not set. ' +
    'Do not invent preferences or restaurant names. Put allergies and foods to avoid in "avoids".\n' +
    `Previous preferences: ${JSON.stringify(previousPreferences)}\n` +
    `Latest user message: ${message}`;

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
    },
  });

  return parseDiningRequestResponse(response.text);
}

// Plain-text explanation used when there is no key or the AI call fails
function fallbackExplanation(topPicks, groupInfo) {
  if (!topPicks.length) {
    return 'No restaurants fit everyone\'s budget, distance and dietary needs. Try raising the budget or widening the radius.';
  }
  const best = topPicks[0];
  const parts = [`${best.name} is the top match with a score of ${best.score}.`];
  if (groupInfo.groupBudget) parts.push(`It fits the group's budget of ${groupInfo.groupBudget}.`);
  if (groupInfo.restrictions.length) parts.push(`It avoids: ${groupInfo.restrictions.join(', ')}.`);
  return parts.join(' ');
}

async function explainTopPicks(topPicks, groupInfo = { groupBudget: null, restrictions: [] }) {
  const ai = getClient();
  if (!ai || !topPicks.length) return fallbackExplanation(topPicks, groupInfo);

  const list = topPicks
    .map((r, i) => `${i + 1}. ${r.name} (${r.cuisine || 'n/a'}), price ${r.avgPrice}, rating ${r.rating}, ${r.distanceKm} km, score ${r.score}`)
    .join('\n');

  const prompt =
    `A group is choosing where to eat. Group budget: ${groupInfo.groupBudget ?? 'not set'}. ` +
    `Foods the group cannot eat: ${groupInfo.restrictions.join(', ') || 'none'}.\n` +
    `Top matches:\n${list}\n\n` +
    `In 3 to 4 short, friendly sentences, explain why the first one is the best pick ` +
    `and what the others offer. Use only the facts above; do not invent details.`;

  try {
    const response = await ai.models.generateContent({ model: MODEL, contents: prompt });
    return (response.text || '').trim() || fallbackExplanation(topPicks, groupInfo);
  } catch (err) {
    console.error('Gemini error:', err.message);
    return fallbackExplanation(topPicks, groupInfo);
  }
}

module.exports = { explainTopPicks, interpretDiningRequest, parseDiningRequestResponse };