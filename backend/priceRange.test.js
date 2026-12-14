const assert = require('node:assert/strict');
const test = require('node:test');
const { isUnderPriceRangeBudget } = require('./priceRange');

test('excludes a listed price range that exceeds the budget', () => {
  assert.equal(isUnderPriceRangeBudget('₱250 – ₱480', 300), false);
});

test('requires the range maximum to be strictly under the budget', () => {
  assert.equal(isUnderPriceRangeBudget('₱150 – ₱300', 300), false);
  assert.equal(isUnderPriceRangeBudget('₱150 – ₱299', 300), true);
});

test('parses comma-separated prices and rejects unknown ranges', () => {
  assert.equal(isUnderPriceRangeBudget('₱1,000 - ₱1,500', 1600), true);
  assert.equal(isUnderPriceRangeBudget('Price varies', 300), false);
});
