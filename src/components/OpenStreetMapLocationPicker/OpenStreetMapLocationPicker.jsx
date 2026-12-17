import { useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, CircularProgress, TextField, Typography } from '@mui/material';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import SearchIcon from '@mui/icons-material/Search';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { getBrowserLocation, reverseGeocodeLocation } from '../../services/deliveryLocationService.js';
import { geocodeOpenStreetMap } from '../../services/openStreetMapService.js';
import './OpenStreetMapLocationPicker.css';

const DEFAULT_CENTER = { lat: 17.385, lng: 78.4867 };
const pointFor = (location) => {
  const lat = Number(location?.latitude ?? location?.coordinates?.lat);
  const lng = Number(location?.longitude ?? location?.coordinates?.lng);
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : DEFAULT_CENTER;
};
const markerIcon = L.divIcon({
  className: 'osm-location-marker',
  html: '<span></span>',
  iconSize: [24, 32],
  iconAnchor: [12, 30],
});

export default function OpenStreetMapLocationPicker({
  value,
  onChange,
  autoLocate = false,
  autoFocusSearch = false,
  confirmLabel = 'Confirm Location',
  onConfirm,
  showConfirm = true,
}) {
  const mapNode = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const active = useRef(true);
  const onChangeRef = useRef(onChange);
  const searchRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);
  const [searching, setSearching] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [localSelection, setSelection] = useState(value || null);
  const selection = value || localSelection;

  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);

  const publishSelection = (place) => {
    setSelection(place);
    onChangeRef.current?.(place);
  };

  const selectionFromPlace = (place, coordinates, source = 'manual') => {
    const lat = Number(coordinates.lat);
    const lng = Number(coordinates.lng);
    const address = place?.address || place?.subtitle || place?.display_name || '';
    return {
      ...place,
      id: place?.id || `osm-${lat.toFixed(6)}-${lng.toFixed(6)}`,
      provider: 'OPENSTREETMAP',
      providerPlaceId: place?.providerPlaceId || String(place?.place_id || place?.osm_id || ''),
      source,
      title: place?.title || place?.city || 'Selected location',
      subtitle: address,
      address,
      latitude: lat,
      longitude: lng,
      coordinates: { lat, lng },
    };
  };

  const moveMarker = (coordinates, zoom = 17) => {
    mapRef.current?.setView(coordinates, zoom);
    markerRef.current?.setLatLng(coordinates);
  };

  const choosePoint = async (coordinates, source = 'manual') => {
    const lat = Number(coordinates.lat);
    const lng = Number(coordinates.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    moveMarker({ lat, lng });
    publishSelection(selectionFromPlace({ title: 'Selected map point' }, { lat, lng }, source));
    setGeocoding(true);
    setError('');
    try {
      const place = await reverseGeocodeLocation(lat, lng);
      if (active.current) publishSelection(selectionFromPlace(place, { lat, lng }, source));
    } catch (reason) {
      if (active.current) setError(reason?.message || 'Address lookup is temporarily unavailable. You can still use this map point.');
    } finally {
      if (active.current) setGeocoding(false);
    }
  };

  const locate = async () => {
    setLocating(true);
    setError('');
    try {
      const coordinates = await getBrowserLocation();
      if (active.current) await choosePoint(coordinates, 'gps');
    } catch (reason) {
      const message = reason?.code === 1
        ? 'Location permission was denied. Search for an address or select a point on the map.'
        : reason?.code === 3
          ? 'Location request timed out. Search manually or try again.'
          : reason?.message || 'Current location is unavailable.';
      if (active.current) setError(message);
    } finally {
      if (active.current) setLocating(false);
    }
  };

  const searchLocation = async (event) => {
    event.preventDefault();
    const search = query.trim();
    if (!search) return;
    setSearching(true);
    setError('');
    try {
      const place = await geocodeOpenStreetMap(search);
      if (!place) throw new Error('No matching address was found. Try adding the city or pincode.');
      const coordinates = { lat: Number(place.lat ?? place.latitude), lng: Number(place.lng ?? place.longitude) };
      const next = selectionFromPlace(place, coordinates, 'manual');
      moveMarker(coordinates);
      publishSelection(next);
    } catch (reason) {
      if (active.current) setError(reason?.message || 'Address search is temporarily unavailable.');
    } finally {
      if (active.current) setSearching(false);
    }
  };

  useEffect(() => {
    active.current = true;
    const center = pointFor(value);
    const map = L.map(mapNode.current, { zoomControl: true, scrollWheelZoom: true }).setView(center, value ? 16 : 12);
    mapRef.current = map;
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>',
    }).addTo(map);
    const marker = L.marker(center, { draggable: true, icon: markerIcon, title: 'Delivery location' }).addTo(map);
    markerRef.current = marker;
    map.on('click', (event) => choosePoint(event.latlng));
    marker.on('dragend', (event) => choosePoint(event.target.getLatLng()));
    const loadingFrame = requestAnimationFrame(() => {
      if (active.current) setLoading(false);
    });
    if (autoFocusSearch) requestAnimationFrame(() => searchRef.current?.focus());
    const locateFrame = autoLocate && !value
      ? requestAnimationFrame(() => { if (active.current) void locate(); })
      : null;
    return () => {
      active.current = false;
      cancelAnimationFrame(loadingFrame);
      if (locateFrame !== null) cancelAnimationFrame(locateFrame);
      map.off();
      marker.off();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  // Initialize Leaflet once; map interactions use stable refs for parent callbacks.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!value || !mapRef.current) return;
    const point = pointFor(value);
    mapRef.current.setView(point, 16);
    markerRef.current?.setLatLng(point);
  }, [value]);

  return <Box className="osm-location-picker">
    <Box component="form" className="osm-location-search" onSubmit={searchLocation}>
      <TextField inputRef={searchRef} size="small" fullWidth value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search address, place or pincode" inputProps={{ 'aria-label': 'Search address, place or pincode' }} />
      <Button type="submit" variant="outlined" startIcon={searching ? <CircularProgress size={16} /> : <SearchIcon />} disabled={searching || !query.trim()}>Search</Button>
    </Box>
    <Box className="osm-location-map-wrap">
      <Box ref={mapNode} className="osm-location-map" aria-label="OpenStreetMap delivery location selector" />
      {loading && <Box className="osm-location-loading"><CircularProgress size={26} /><Typography>Loading map...</Typography></Box>}
      <Button className="osm-location-current" variant="contained" startIcon={locating ? <CircularProgress size={16} color="inherit" /> : <MyLocationIcon />} disabled={locating || loading} onClick={locate}>{locating ? 'Locating...' : 'Use current location'}</Button>
    </Box>
    {error && <Alert severity="warning">{error}</Alert>}
    {selection && <Box className="osm-location-address"><Typography fontWeight={800}>{selection.title || 'Selected location'}</Typography><Typography>{selection.address || selection.subtitle || 'Map coordinates selected'}</Typography>{geocoding && <Typography variant="caption">Looking up address...</Typography>}<Typography variant="caption" component="a" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">Map and address data &copy; OpenStreetMap contributors</Typography></Box>}
    {showConfirm && onConfirm && <Button fullWidth variant="contained" disabled={!selection || geocoding || loading} onClick={() => onConfirm(selection)}>{confirmLabel}</Button>}
  </Box>;
}
