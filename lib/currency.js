// Currency formatting utility
const currencySymbols = {
  USD: "$",
  INR: "₹",
  EUR: "€",
  GBP: "£",
  JPY: "¥",
  AUD: "$",
  CAD: "$",
};

const currencyNames = {
  USD: "USD",
  INR: "INR",
  EUR: "EUR",
  GBP: "GBP",
  JPY: "JPY",
  AUD: "AUD",
  CAD: "CAD",
};

/**
 * Format amount with currency symbol
 * @param {number} amount - The amount to format
 * @param {string} currency - Currency code (e.g., 'USD', 'INR')
 * @returns {string} Formatted amount (e.g., '$100.00', '₹1,000.00')
 */
export function formatCurrency(amount, currency = "USD") {
  const symbol = currencySymbols[currency] || "$";
  const formatted = Math.abs(amount).toFixed(2);
  
  return `${symbol}${formatted}`;
}

/**
 * Format amount with sign and currency
 * @param {number} amount - The amount to format
 * @param {string} currency - Currency code
 * @returns {string} Formatted amount with sign (e.g., '+$100.00', '-₹1,000.00')
 */
export function formatCurrencyWithSign(amount, currency = "USD") {
  const symbol = currencySymbols[currency] || "$";
  const isNegative = amount < 0;
  const formatted = Math.abs(amount).toFixed(2);
  
  return isNegative ? `-${symbol}${formatted}` : `+${symbol}${formatted}`;
}

/**
 * Get currency symbol
 * @param {string} currency - Currency code
 * @returns {string} Currency symbol
 */
export function getCurrencySymbol(currency = "USD") {
  return currencySymbols[currency] || "$";
}

export default {
  formatCurrency,
  formatCurrencyWithSign,
  getCurrencySymbol,
};
