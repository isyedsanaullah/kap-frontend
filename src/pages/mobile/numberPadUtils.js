/**
 * Applies a keypad press (`'0'..'9'`, `'.'`, `'back'`, `'clear'`) to a raw numeric string.
 */
export function pressKey(value, key, decimals = 2) {
  const cur = String(value ?? '');
  if (key === 'clear') return '';
  if (key === 'back') return cur.slice(0, -1);
  if (key === '.') {
    return !decimals || cur.includes('.') ? cur : `${cur || '0'}.`;
  }
  if (!/^\d$/.test(key)) return cur;
  const next = cur === '0' ? key : cur + key;
  const [whole, fraction = ''] = next.split('.');
  return whole.length > 9 || fraction.length > decimals ? cur : next;
}

/**
 * Formats a raw numeric string for display while keeping trailing dots or decimal zeros.
 */
export function formatDisplayNumber(raw) {
  const s = String(raw ?? '');
  if (!s) return '';
  const hasDot = s.includes('.');
  const [whole, frac = ''] = s.split('.');
  const formattedWhole = whole ? Number(whole).toLocaleString('en-US') : '0';
  return hasDot ? `${formattedWhole}.${frac}` : formattedWhole;
}
