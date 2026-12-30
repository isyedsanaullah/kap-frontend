const TITLES = {
  LOGIN_ALERT: 'Login alert',
  SALE_UPDATE_RESTORE: 'Stock restored',
  SALE_UPDATE_DEDUCT: 'Stock deducted',
};

export function getNotificationTitle(type = '') {
  if (TITLES[type]) return TITLES[type];
  const label = (type || 'SYSTEM_ALERT').replace(/_/g, ' ').toLowerCase();
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function cleanMessage(message = '') {
  return String(message || '').replace(/^[^\p{L}\p{N}"]+/u, '').trim();
}

export function extractAccountName(item) {
  const msg = String(item?.message || '');
  const quoted = msg.match(/"(.+?)"/)?.[1];
  if (quoted) return quoted;
  if (item?.data?.email) return item.data.email;
  return '';
}

export function formatLoginDevice(item) {
  const d = item?.data || {};
  const rawType = String(d.deviceType || '').toLowerCase();
  const os = String(d.os || '').trim();
  const osLow = os.toLowerCase();
  const deviceName = String(d.deviceName || '').trim();
  const browser = String(d.browser || '').trim();

  let kind = '';
  if (osLow.includes('windows')) kind = 'Windows';
  else if (osLow.includes('iphone') || osLow.includes('ios')) kind = 'iPhone';
  else if (osLow.includes('android')) kind = rawType === 'tablet' ? 'Android tablet' : 'Android phone';
  else if (osLow.includes('ipad')) kind = 'iPad';
  else if (osLow.includes('mac')) kind = 'Mac';
  else if (osLow.includes('linux')) kind = 'Linux';
  else if (rawType === 'mobile') kind = 'Phone';
  else if (rawType === 'tablet') kind = 'Tablet';
  else if (rawType === 'desktop') kind = 'Desktop';

  if (!kind && deviceName && deviceName.toLowerCase() !== 'unknown device') {
    kind = deviceName;
  }
  if (!kind) kind = 'Unknown device';

  const parts = [kind];
  if (browser && browser.toLowerCase() !== 'unknown browser' && !kind.toLowerCase().includes(browser.toLowerCase())) {
    parts.push(browser);
  }
  return parts.join(' · ');
}

export function formatAlertDateTime(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const sameYear = d.getFullYear() === new Date().getFullYear();
  const datePart = d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
  const timePart = d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${datePart} · ${timePart}`;
}
