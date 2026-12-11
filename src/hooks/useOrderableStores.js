import { useEffect, useMemo, useState } from 'react';
import { getCachedStoreDeliveryQuote } from '../services/catalogApi';
import { GLOBAL_STORE_LISTING, isGlobalStore, parseDeliveryModes, storeDeliversTo } from '../utils/storeDelivery';

export const useOrderableStores = (stores = [], location = null, hasGlobalProducts = false) => {
  const [resolvedStores, setResolvedStores] = useState(null);
  const globalStores = useMemo(() => {
    const result = stores.filter(isGlobalStore);
    if (hasGlobalProducts && !result.length) result.push(GLOBAL_STORE_LISTING);
    return result;
  }, [stores, hasGlobalProducts]);
  const localStores = useMemo(() => stores.filter((store) => storeDeliversTo(store, location)), [stores, location]);
  const hasCoordinates = Number.isFinite(Number(location?.latitude)) && Number.isFinite(Number(location?.longitude));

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
        const hasStoreDeliveryMode = parseDeliveryModes(store.deliveryModes).some((mode) => !mode.toLowerCase().includes('pickup'));
        return quote?.deliveryAvailable && hasDeliveryMethod && hasStoreDeliveryMode ? store : null;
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
