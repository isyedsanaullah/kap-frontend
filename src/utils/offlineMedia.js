import { setMeta } from '../db/localDB';

/**
 * Fetch a remote image URL and encode as a compact Data URL for offline display.
 * Fails gracefully (returns '') if blocked by CORS or while offline.
 */
export async function fetchImageAsDataUrl(url) {
  if (!url || typeof url !== 'string') return '';
  if (url.startsWith('data:')) return url;
  try {
    const res = await fetch(url, { mode: 'cors' });
    if (!res.ok) return '';
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => resolve('');
      reader.readAsDataURL(blob);
    });
  } catch {
    return '';
  }
}

/**
 * Cache company info + owner profile photo & logo locally inside IndexedDB `meta`.
 */
export async function cacheCompanySnapshot(company, existingMeta = null) {
  if (!company) return existingMeta || null;

  const ownerImageDataUrl =
    company.ownerImage &&
    existingMeta?.ownerImage === company.ownerImage &&
    existingMeta?.ownerImageDataUrl
      ? existingMeta.ownerImageDataUrl
      : company.ownerImage
        ? await fetchImageAsDataUrl(company.ownerImage)
        : '';

  const logoDataUrl =
    company.logo && existingMeta?.logo === company.logo && existingMeta?.logoDataUrl
      ? existingMeta.logoDataUrl
      : company.logo
        ? await fetchImageAsDataUrl(company.logo)
        : '';

  const snapshot = {
    ...company,
    ownerImageDataUrl,
    logoDataUrl,
    cachedAt: new Date().toISOString(),
  };
  await setMeta('company_profile', snapshot);
  return snapshot;
}
