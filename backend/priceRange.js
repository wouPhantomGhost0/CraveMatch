function isUnderPriceRangeBudget(priceRange, budget) {
  const budgetLimit = Number(budget);
  if (!Number.isFinite(budgetLimit)) return false;

  const amounts = String(priceRange || '').match(/\d[\d,]*(?:\.\d+)?/g);
  if (!amounts) return false;

  const maximumListedPrice = Number(amounts[amounts.length - 1].replace(/,/g, ''));
  return Number.isFinite(maximumListedPrice) && maximumListedPrice < budgetLimit;
}

module.exports = { isUnderPriceRangeBudget };
