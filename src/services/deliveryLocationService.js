import { browserLocation } from '../utils/browserLocation.js';
import { reverseGeocodeOpenStreetMap } from './openStreetMapService.js';

export const getBrowserLocation = () => browserLocation();

export const reverseGeocodeLocation = async (lat, lng) => {
  const latitude = Number(lat);
  const longitude = Number(lng);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) throw new Error('Invalid location coordinates.');
  const place = await reverseGeocodeOpenStreetMap(latitude, longitude);
  if (!place?.address) throw new Error('No readable address was found for this location.');
  return {
    ...place,
    id: `osm-${latitude.toFixed(6)}-${longitude.toFixed(6)}`,
    provider: 'OPENSTREETMAP',
    source: 'manual',
    latitude,
    longitude,
    coordinates: { lat: latitude, lng: longitude },
  };
};

export const getCurrentDeliveryLocation = async () => {
  const coordinates = await getBrowserLocation();
  try {
    const place = await reverseGeocodeLocation(coordinates.lat, coordinates.lng);
    return { ...place, source: 'gps' };
  } catch {
    return {
      id: `gps-${Number(coordinates.lat).toFixed(6)}-${Number(coordinates.lng).toFixed(6)}`,
      provider: 'BROWSER_GEOLOCATION',
      source: 'gps',
      title: 'Near you',
      address: '',
      addressUnresolved: true,
      city: '',
      latitude: coordinates.lat,
      longitude: coordinates.lng,
      coordinates: { lat: coordinates.lat, lng: coordinates.lng },
    };
  }
};
