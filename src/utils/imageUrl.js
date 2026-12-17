import { serviceBaseUrl } from '../config/serviceRoutes.js';

export const normalizeImageUrl = (value) => {
  const input = String(value || '').trim();
  if (!input) return '';
  try {
    const url = new URL(input, typeof window === 'undefined' ? 'https://app.invalid' : window.location.origin);
    const driveFile = url.pathname.match(/\/file\/d\/([^/]+)/);
    const driveId = driveFile?.[1] || (url.hostname === 'drive.google.com' ? url.searchParams.get('id') : '');
    if (driveId && ['drive.google.com', 'www.drive.google.com'].includes(url.hostname)) {
      const configuredBase = serviceBaseUrl('catalog', import.meta.env).replace(/\/+$/, '');
      const origin = typeof window === 'undefined' ? 'https://app.invalid' : window.location.origin;
      const base = new URL(configuredBase, origin).href.replace(/\/+$/, '');
      const proxy = base + '/api/v1/media/drive/' + encodeURIComponent(driveId);
      const resourceKey = url.searchParams.get('resourcekey');
      return proxy + (resourceKey ? '?resourceKey=' + encodeURIComponent(resourceKey) : '');
    }
    return url.href;
  } catch {
    return input;
  }
};

export const isValidImageUrl = (value) => {
  if (!String(value || '').trim()) return true;
  try {
    const base = typeof window === 'undefined' ? 'https://app.invalid' : window.location.origin;
    const url = new URL(String(value).trim(), base);
    const isDriveProxy = /\/api\/v1\/media\/drive\/[A-Za-z0-9_-]{10,200}$/.test(url.pathname);
    const isDriveHost = ['drive.google.com', 'www.drive.google.com'].includes(url.hostname);
    const hasDriveFile = /\/file\/d\/[^/]+/.test(url.pathname) || Boolean(url.searchParams.get('id'));
    const isLocalCatalogImage = url.origin === new URL(base).origin && url.pathname.startsWith('/catalog-images/');
    return isDriveProxy || isLocalCatalogImage || (url.protocol === 'https:' && isDriveHost && hasDriveFile);
  } catch {
    return false;
  }
};
