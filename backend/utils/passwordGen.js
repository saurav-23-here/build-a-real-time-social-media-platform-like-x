const crypto = require('crypto');

/**
 * Task 2 Requirement:
 * Generates a random password using ONLY uppercase (A-Z) and lowercase (a-z) letters.
 * Explicitly excludes all numbers (0-9) and special characters.
 */
function generateLettersOnlyPassword(length = 12) {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  const safeLength = Math.max(8, Math.min(32, Number(length) || 12));
  let result = '';

  // Ensure at least one uppercase and one lowercase letter
  const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const lower = 'abcdefghijklmnopqrstuvwxyz';
  result += upper[crypto.randomInt(0, upper.length)];
  result += lower[crypto.randomInt(0, lower.length)];

  for (let i = 2; i < safeLength; i++) {
    const idx = crypto.randomInt(0, letters.length);
    result += letters[idx];
  }

  // Fisher-Yates shuffle using crypto.randomInt
  const arr = result.split('');
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }

  return arr.join('');
}

module.exports = { generateLettersOnlyPassword };
