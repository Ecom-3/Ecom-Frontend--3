import { useEffect, useMemo, useState } from 'react';
import { getCachedStoreDeliveryQuote } from '../services/catalogApi';
import { GLOBAL_STORE_LISTING, isGlobalStore } from '../utils/storeDelivery';

const hasCoordinate = (value, limit) => value !== null && value !== undefined
  && String(value).trim() !== '' && Number.isFinite(Number(value)) && Math.abs(Number(value)) <= limit;

const canCheckLocalDelivery = (store = {}) => {
  const delivery = typeof store.delivery === 'string' ? store.delivery.toLowerCase() : store.delivery;
  return !isGlobalStore(store)
    && store.active !== false
    && store.deliveryEnabled !== false
    && !['inactive', 'closed'].includes(String(store.status || '').toLowerCase())
    && String(store.availability || '').toLowerCase() !== 'unavailable'
    && ![false, 'no', 'false'].includes(delivery)
    && hasCoordinate(store.latitude, 90)
    && hasCoordinate(store.longitude, 180);
};

export const useOrderableStores = (stores = [], location = null, hasGlobalProducts = false) => {
  const [resolvedStores, setResolvedStores] = useState(null);
  const globalStores = useMemo(() => {
    const result = stores.filter(isGlobalStore);
    if (hasGlobalProducts && !result.length) result.push(GLOBAL_STORE_LISTING);
    return result;
  }, [stores, hasGlobalProducts]);
  // Delivery-zone rules are authoritative. Do not pre-filter with the legacy
  // store.deliveryRadiusKm field, which may be unset for stores configured
  // exclusively through radius zones.
  const localStores = useMemo(() => stores.filter(canCheckLocalDelivery), [stores]);
  const hasCoordinates = hasCoordinate(location?.latitude, 90) && hasCoordinate(location?.longitude, 180);

  useEffect(() => {
    let cancelled = false;
    if (!hasCoordinates) return () => { cancelled = true; };
    Promise.all(localStores.map(async (store) => {
      try {
        const quote = await getCachedStoreDeliveryQuote(store.id, {
          latitude: Number(location.latitude), longitude: Number(location.longitude),
        });
        const hasDeliveryMethod = (quote?.methods || []).some((method) => method.enabled !== false
          && !String(method.deliveryType || '').toLowerCase().includes('pickup'));
        return quote?.deliveryAvailable && hasDeliveryMethod ? store : null;
      } catch {
        return null;
      }
    })).then((results) => {
      if (!cancelled) setResolvedStores({ stores, location, hasGlobalProducts, value: [...results.filter(Boolean), ...globalStores] });
    });
    return () => { cancelled = true; };
  }, [stores, location, hasGlobalProducts, hasCoordinates, localStores, globalStores]);

  const resolvedMatchesCurrent = resolvedStores?.stores === stores
    && resolvedStores?.location === location
    && resolvedStores?.hasGlobalProducts === hasGlobalProducts;
  return hasCoordinates && resolvedMatchesCurrent ? resolvedStores.value : globalStores;
};
