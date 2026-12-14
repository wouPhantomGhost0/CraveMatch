const assert = require('node:assert/strict');
const test = require('node:test');
const { parseDiningRequestResponse } = require('./aiService');

test('parses an out-of-scope response without creating dining preferences', () => {
  const result = parseDiningRequestResponse(
    JSON.stringify({
      intent: 'out_of_scope',
      location: '',
      maxBudget: null,
      wants: [],
      avoids: [],
    })
  );

  assert.equal(result.intent, 'out_of_scope');
  assert.deepEqual(result.preferences, {
    location: '',
    maxBudget: null,
    wants: [],
    avoids: [],
  });
});

test('parses conversational small talk as a greeting', () => {
  const result = parseDiningRequestResponse(
    JSON.stringify({
      intent: 'greeting',
      location: '',
      maxBudget: null,
      wants: [],
      avoids: [],
    })
  );

  assert.equal(result.intent, 'greeting');
  assert.deepEqual(result.preferences, {
    location: '',
    maxBudget: null,
    wants: [],
    avoids: [],
  });
});

test('keeps extracted preferences for an in-scope dining request', () => {
  const result = parseDiningRequestResponse(
    JSON.stringify({
      intent: 'dining',
      location: ' Digos City ',
      maxBudget: 250,
      wants: [' Ramen ', 3],
      avoids: [' shellfish '],
    })
  );

  assert.equal(result.intent, 'dining');
  assert.deepEqual(result.preferences, {
    location: 'Digos City',
    maxBudget: 250,
    wants: ['Ramen'],
    avoids: ['shellfish'],
  });
});

test('rejects a response that does not classify the request', () => {
  assert.throws(
    () => parseDiningRequestResponse('{"location":"","maxBudget":null,"wants":[],"avoids":[]}'),
    /invalid preference data/
  );
});
