import { useEffect, useRef, useState } from 'react';
import { Alert, Box, Typography } from '@mui/material';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './DemoTrackingMap.css';

const point = (location) => {
  if (location?.latitude == null || location?.longitude == null) return null;
  const lat = Number(location.latitude);
  const lng = Number(location.longitude);
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
};

const markerFor = (label) => L.divIcon({
  className: 'osm-tracking-marker',
  html: `<span>${label}</span>`,
  iconSize: [30, 30],
  iconAnchor: [15, 15],
});

export default function DemoTrackingMap({ store, destination, demo = true }) {
  const node = useRef(null);
  const [error, setError] = useState('');
  const storeLatitude = store?.latitude;
  const storeLongitude = store?.longitude;
  const storeName = store?.name;
  const destinationLatitude = destination?.latitude;
  const destinationLongitude = destination?.longitude;

  useEffect(() => {
    const storePoint = point({ latitude: storeLatitude, longitude: storeLongitude });
    const deliveryPoint = point({ latitude: destinationLatitude, longitude: destinationLongitude });
    if (!storePoint && !deliveryPoint || !node.current) return undefined;
    const map = L.map(node.current, { scrollWheelZoom: false }).setView(storePoint || deliveryPoint, 13);
    const tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>',
    }).addTo(map);
    const bounds = L.latLngBounds([]);
    if (storePoint) {
      L.marker(storePoint, { icon: markerFor('S'), title: storeName || 'Store' }).addTo(map);
      bounds.extend(storePoint);
    }
    if (deliveryPoint) {
      L.marker(deliveryPoint, { icon: markerFor('H'), title: 'Delivery address' }).addTo(map);
      bounds.extend(deliveryPoint);
    }
    if (storePoint && deliveryPoint) map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
    tiles.on('tileerror', () => setError('Map tiles could not be loaded. Check your internet connection.'));
    tiles.on('load', () => setError(''));
    const resize = window.requestAnimationFrame(() => map.invalidateSize());
    return () => {
      window.cancelAnimationFrame(resize);
      map.remove();
    };
  }, [storeLatitude, storeLongitude, storeName, destinationLatitude, destinationLongitude]);

  if (!point(store) && !point(destination)) return <Alert severity="info">Map locations are not recorded for this {demo ? 'demo ' : ''}order.</Alert>;
  return <Box sx={{ position: 'relative', mt: 2 }}>
    <Box ref={node} aria-label="OpenStreetMap showing store and delivery address" sx={{ height: { xs: 280, md: 360 }, width: '100%', bgcolor: '#eef2f3', borderRadius: 1, overflow: 'hidden' }} />
    {error && <Alert severity="warning" sx={{ mt: 1 }}>{error}</Alert>}
    <Typography variant="caption" color="text.secondary">Store and delivery address only. No live rider location is available.</Typography>
  </Box>;
}
