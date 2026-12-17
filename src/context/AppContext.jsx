import { translate, normalizeLanguage, languageCode } from '../i18n/index';
import { readLanguage, persistLanguage } from '../i18n/preferences';
import { customerAuthService } from '../services/customerAuthService';
import { orgAccessService } from '../services/orgAccessService';
import { createContext, useState, useEffect, useMemo, useRef } from 'react';
import { readSelectedLocation, storeSelectedLocation, clearSelectedLocation as resetSelectedLocation } from '../utils/selectedLocation';
import { customerProfileService } from '../services/customerProfileService';
import { getCustomerOrders, normalizeOrder, orderDeliveryAddress } from '../services/orderApi';
import { getProducts, getCategories, getCategoryProducts, getPublicStoreProducts, getStoreProducts, getStores, getBanners } from '../services/catalogApi';
import { adaptProductList, adaptCategoryList, adaptStoreProductList, adaptBannerList } from '../services/catalogAdapter';
import { addCartItem, calculateCartTotal, clearCartItems, createCart, getActiveCart, getActiveCarts, getCart, moveSavedCartItemToCart, removeCartItem, removeSavedCartItemForLater, saveCartItemForLater, updateCartItem } from '../services/cartApi';
import { rememberProductStore, resolveProductStore } from '../services/productStoreResolver';
import { cleanDisplayText } from '../utils/textEncoding';
import { getPublicInventoryAvailability } from '../services/inventoryApi';
import { migrateGuestCart } from '../utils/migrateGuestCart.js';
import { loadCustomerCart } from '../utils/loadCustomerCart.js';
import { planCartLineMutation, sameCartLine } from '../utils/cartLineMutation.js';
import { mergeCartItems, replaceSavedItemsForCart } from '../utils/cartState.js';
import { logCartDiagnostic, logCartSnapshot } from '../utils/cartDiagnostics.js';
import { validateCheckoutAvailability } from '../utils/checkoutAvailability';
import { isCustomerSession, resolveCustomerId } from '../utils/customerSession.js';
import { readGuestList, writeGuestList } from '../utils/guestCommerceStorage.js';
import { addressFieldsFromSavedStreet } from '../utils/addressPrefill';

// eslint-disable-next-line react-refresh/only-export-components
export const AppContext = createContext();

const GUEST_CART_ID = 'guest-local-cart';
const cleanLocationText = (value) => String(value || '')
  .split(',')
  .map((part) => part.trim())
  .filter((part) => part && !/^undefined$/i.test(part) && !/^null$/i.test(part))
  .join(', ')
  .replace(/\s+/g, ' ')
  .trim();

const tokenCustomerId = () => {
  try {
    const token = sessionStorage.getItem('authToken') || '';
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return String(payload.accountType || '').toLowerCase() === 'customer' ? payload.customerId || null : null;
  } catch { return null; }
};

const tokenRole = () => {
  try {
    const token = sessionStorage.getItem('authToken') || '';
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    const rawRole = payload.role || payload.userRole || payload.roles?.[0] || payload.authorities?.[0] || '';
    return String(rawRole).replace(/^ROLE_/i, '').toLowerCase().replace(/_/g, '-');
  } catch { return ''; }
};

const initialGuestList = (kind) => {
  try {
    const token = sessionStorage.getItem('authToken') || '';
    const claims = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (Number(claims.exp) * 1000 > Date.now()) return [];
  } catch { /* Continue with in-memory guest state when session storage is unavailable. */ }
  return readGuestList(kind);
};

export const AppProvider = ({ children }) => {
  const [sessionToken, setSessionToken] = useState(() => {
    try { return sessionStorage.getItem('authToken') || ''; }
    catch { return ''; }
  });
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    try {
      const token = sessionStorage.getItem('authToken');
      const claims = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      return claims.exp * 1000 > Date.now();
    } catch { return false; }
  });
  const [authReady, setAuthReady] = useState(() => !isLoggedIn);
  const [authError, setAuthError] = useState('');

  const guestCartItemsRef = useRef(initialGuestList('cart'));
  const readGuestCartItems = () => guestCartItemsRef.current;
  const [cartItems, setCartItems] = useState(() => initialGuestList('cart'));
  const [activeCart, setActiveCart] = useState(null);
  const [cartLoading, setCartLoading] = useState(false);
  const cartMutationPending = useRef(false);
  const cartHydrationRequest = useRef(0);
  const cartHydrationPromise = useRef(null);
  const [cartError, setCartError] = useState('');
  const [cartUnavailable, setCartUnavailable] = useState(false);

  const [user, setUser] = useState(null);
  const [wishlistItems, setWishlistItems] = useState(() => initialGuestList('wishlist'));
  const [addresses, setAddresses] = useState([]);
  const [savedForLater, setSavedForLater] = useState(() => initialGuestList('saved'));
  // Delivery addresses derived from this customer's previous orders (not persisted, refreshed on login).
  const [orderAddresses, setOrderAddresses] = useState([]);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [catalogStoreProducts, setCatalogStoreProducts] = useState([]);
  const [catalogStores, setCatalogStores] = useState([]);
  const [catalogCategories, setCatalogCategories] = useState([]);
  const [catalogBanners, setCatalogBanners] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedLocation, setSelectedLocation] = useState(() => readSelectedLocation());
  const [userCity, setUserCity] = useState(() => readSelectedLocation()?.city || '');
  const [homeSearchQuery, setHomeSearchQuery] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState(() => {
    const savedLocation = readSelectedLocation();
    return savedLocation ? cleanLocationText(savedLocation.address || [savedLocation.title, savedLocation.city].filter(Boolean).join(', ')) : '';
  });
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [deliveryMode, setDeliveryModeState] = useState('delivery');
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const setDeliveryMode = (mode) => {
    const next = mode === 'pickup' ? 'pickup' : 'delivery';
    setDeliveryModeState(next);
  };

  const cartCount = cartItems.length;
  const localCartTotal = (items = cartItems) => items.reduce((sum, item) => sum + Number(item.price || item.unitPrice || 0) * Number(item.quantity || 0), 0);
  // activeCart represents only one store. Sum visible lines for a multi-store cart.
  const cartTotal = localCartTotal();
  const activeCustomerId = useMemo(() => resolveCustomerId({ role: user?.role, tokenCustomerId: tokenCustomerId(), userId: user?.id }), [user?.id, user?.role]);
  const currentCustomerId = () => activeCustomerId;

  const resolveProductIdentity = (product) => {
    const variant = product?.variant || product?.selectedVariant || product?.variants?.[0] || {};
    return {
      productId: product?.productId || product?.id || variant?.productId || null,
      variantId: product?.variantId ?? variant?.variantId ?? variant?.id ?? null,
    };
  };

  const sameCatalogItem = sameCartLine;

  const catalogItemKey = (item) => `${item?.storeId || 'store'}:${item?.productId || ''}:${item?.variantId ?? 'product'}`;

  const adaptCartItem = (item, cart = null) => {
    const cartStore = cart?.storeId
      ? {
          storeId: cart.storeId,
          store: cart.storeName || cart.store || item?.store || item?.storeName || cart.storeId,
          storeName: cart.storeName || cart.store || item?.storeName || item?.store || cart.storeId,
        }
      : {};
    const source = resolveProductStore({ ...cartStore, ...item }, catalogProducts) || {};
    return {
      ...source,
      ...cartStore,
      ...item,
      storeId: item?.storeId || cartStore.storeId || source.storeId,
      store: item?.store || item?.storeName || cartStore.store || source.store,
      storeName: item?.storeName || item?.store || cartStore.storeName || source.storeName,
      id: item?.id || null,
      cartId: item?.cartId || cart?.id || null,
      productId: item?.productId || null,
      variantId: item?.variantId ?? null,
      productName: cleanDisplayText(item?.productName || item?.title || 'Product'),
      quantity: Number(item?.quantity || 0),
      unitPrice: Number(item?.unitPrice ?? item?.price ?? 0),
      totalPrice: Number(item?.totalPrice ?? Number(item?.unitPrice ?? item?.price ?? 0) * Number(item?.quantity || 0)),
      title: cleanDisplayText(item?.productName || item?.title || 'Product'),
      price: Number(item?.unitPrice ?? item?.price ?? 0),
      weight: cleanDisplayText(item?.weight || (item?.variantId == null ? 'Product-level item' : String(item.variantId))),
    };
  };

  const cartItemsFromResponse = (cart) => {
    const items = Array.isArray(cart?.items) ? cart.items : Array.isArray(cart?.cartItems) ? cart.cartItems : [];
    return items.map((item) => adaptCartItem(item, cart));
  };

  const savedItemsFromResponse = (cart) => (Array.isArray(cart?.savedForLaterItems) ? cart.savedForLaterItems : [])
    .map((item) => adaptCartItem(item, cart));

  const applyCartResponse = (cart) => {
    setActiveCart(cart || null);
    setCartItems(cartItemsFromResponse(cart));
    if (cart?.id) setSavedForLater((items) => [...items.filter((item) => item.cartId !== cart.id), ...savedItemsFromResponse(cart)]);
    setCartUnavailable(false);
    setCartError('');
    return cart;
  };

  const mergeCartResponse = (cart) => {
    const incoming = cartItemsFromResponse(cart);
    const storeId = cart?.storeId || incoming.find((item) => item.storeId)?.storeId || '';
    const cartId = cart?.id || '';
    setActiveCart(cart || null);
    if (cartId) setSavedForLater((items) => replaceSavedItemsForCart(items, savedItemsFromResponse(cart), cartId));
    setCartItems((current) => mergeCartItems(current, incoming, { cartId, storeId }));
    setCartUnavailable(false);
    setCartError('');
    return cart;
  };

  const applyGuestCartItems = (items) => {
    const normalized = items.map(adaptCartItem).filter((item) => item.productId && item.quantity > 0);
    guestCartItemsRef.current = normalized;
    writeGuestList('cart', normalized);
    setCartItems(normalized);
    setActiveCart(normalized.length ? { id: GUEST_CART_ID, status: 'GUEST', totalAmount: localCartTotal(normalized) } : null);
    setCartUnavailable(false);
    setCartError('');
    return normalized;
  };

  const upsertGuestCartItem = (itemPayload) => {
    const items = readGuestCartItems().map(adaptCartItem);
    logCartSnapshot('guest.add.before', items, 'guest in-memory cart');
    const existingIndex = items.findIndex((item) => sameCatalogItem(item, itemPayload));
    const nextItems = [...items];
    if (existingIndex >= 0) {
      const current = nextItems[existingIndex];
      const quantity = Number(current.quantity || 0) + 1;
      nextItems[existingIndex] = { ...current, quantity, totalPrice: Number(current.unitPrice || current.price || 0) * quantity };
    } else {
      nextItems.push({ ...itemPayload, quantity: 1, totalPrice: itemPayload.unitPrice });
    }
    const updated = applyGuestCartItems(nextItems);
    logCartSnapshot('guest.add.after', updated, 'guest in-memory cart');
    return updated;
  };

  const isCartServiceUnavailable = (error) => error?.name === 'TypeError' || Number(error?.status) >= 500;

  const buildCartItem = (product) => {
    if (!product) return null;
    const identity = resolveProductIdentity(product);
    if (!identity.productId) return null;
    const variant = product.variant || product.selectedVariant || product.variants?.find((item) => (item.variantId || item.id) === identity.variantId) || product.variants?.[0] || {};
    const source = rememberProductStore(product) || {};
    return {
      ...source,
      ...product,
      storeId: product.storeId || source.storeId,
      store: product.store || source.store,
      storeName: product.storeName || source.storeName,
      id: identity.productId,
      productId: identity.productId,
      variantId: identity.variantId,
      productName: cleanDisplayText(product.productName || product.title || product.name || 'Product'),
      title: cleanDisplayText(product.title || product.name || 'Product'),
      weight: cleanDisplayText(product.weight || variant.label || variant.weight || variant.name || ''),
      unitPrice: Number(product.unitPrice ?? product.price ?? variant.price ?? 0),
      price: Number(product.unitPrice ?? product.price ?? variant.price ?? 0),
      image: product.image || variant.image || '',
    };
  };

  const resolveCartStoreId = (product) => {
    const explicitStoreId = product?.storeId || product?.sourceStoreId;
    if (explicitStoreId) return explicitStoreId;
    if (product?.fulfillmentType === 'global' || product?.globalProduct === true || product?.deliveryMethod === 'global') return 'global-store';
    const productId = String(product?.productId || product?.id || '');
    const selectedStore = catalogStores.find((store) => store.id === selectedStoreId || store.name === selectedStoreId);
    const hasSelectedStoreMapping = selectedStore && catalogStoreProducts.some((mapping) => String(mapping.productId) === productId
      && String(mapping.storeId) === String(selectedStore.id) && mapping.available !== false && String(mapping.status || 'ACTIVE').toUpperCase() !== 'INACTIVE');
    return hasSelectedStoreMapping ? selectedStore.id : null;
  };

  const cartScopeFor = (product) => ({
    customerId: currentCustomerId(),
    storeId: resolveCartStoreId(product),
  });

  const catalogRequest = useRef(null);
  const loadCatalog = () => {
    if (catalogRequest.current) return catalogRequest.current;
    setCatalogLoading(true);
    setCatalogError(null);
    // Keep the homepage banner and category requests ahead of the larger catalog
    // payloads so they can paint before product data competes for bandwidth/CPU.
    const afterFirstPaint = () => new Promise((resolve) => {
      let frames = 0;
      const nextFrame = () => {
        frames += 1;
        if (frames === 2) resolve();
        else window.requestAnimationFrame(nextFrame);
      };
      window.requestAnimationFrame(nextFrame);
      window.setTimeout(resolve, 200);
    });
    const categoriesRequest = getCategories()
      .then((response) => setCatalogCategories(adaptCategoryList(response || [])))
      .catch((error) => console.warn('Could not refresh categories:', error.message));
    const bannersRequest = getBanners()
      .then((response) => setCatalogBanners(adaptBannerList(response || [])))
      .catch((error) => console.warn('Could not refresh banners:', error.message));
    const priorityBarrier = Promise.all([categoriesRequest, bannersRequest]).then(afterFirstPaint);

    const productsRequest = priorityBarrier.then(() => getProducts({ status: 'ACTIVE' }))
      .then((response) => {
        const products = adaptProductList(response || []);
        setCatalogProducts(products);
        return products;
      })
      .catch((error) => {
        setCatalogError(error.status >= 500 ? 'Products are temporarily unavailable. Please retry in a moment.' : error.message || 'Products are unavailable. Please retry.');
        throw error;
      });
    const storesRequest = priorityBarrier.then(() => getStores())
      .then((response) => {
        setCatalogStores((Array.isArray(response) ? response : response?.content || response?.items || []).filter((store) => !String(store.id || '').startsWith('location-')));
      })
      .catch(() => {
        setCatalogStores([]);
        setCatalogError('Delivery stores could not be loaded. Please retry in a moment.');
      });
    const storeRequest = priorityBarrier.then(() => getPublicStoreProducts('', { status: 'ACTIVE' }));
    const mappingsRequest = Promise.all([productsRequest, storeRequest])
      .then(([products, response]) => {
        const byId = new Map(products.map((product) => [product.productId, product]));
        const storeProducts = adaptStoreProductList(response || [])
          .map((item) => ({ ...item, product: item.product || byId.get(item.productId) || null }));
        setCatalogStoreProducts(storeProducts);
      })
      .catch(() => {
        setCatalogStoreProducts([]);
        setCatalogError('Products and delivery availability could not be loaded. Please retry in a moment.');
      });
    catalogRequest.current = Promise.allSettled([productsRequest, categoriesRequest, bannersRequest, mappingsRequest, storesRequest])
      .finally(() => { catalogRequest.current = null; setCatalogLoading(false); });
    return catalogRequest.current;
  };

  const loadCatalogProducts = async (params = {}) => {
    const response = await getProducts(params);
    const products = adaptProductList(response || []);
    setCatalogProducts(products);
    return products;
  };

  const updateCatalogStore = (store) => {
    setCatalogStores((current) => current.some((item) => item.id === store.id)
      ? current.map((item) => item.id === store.id ? store : item)
      : [...current, store]);
  };
  const removeCatalogStore = (storeId) => {
    setCatalogStores((current) => current.filter((item) => item.id !== storeId));
  };

  const loadCategoryProducts = async (categoryId, params = {}) => {
    const response = await getCategoryProducts(categoryId, params);
    return adaptProductList(response || []);
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadCatalog();
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (isLoggedIn) return;
    writeGuestList('cart', guestCartItemsRef.current);
    writeGuestList('wishlist', wishlistItems);
    writeGuestList('saved', savedForLater);
  }, [isLoggedIn, wishlistItems, savedForLater]);

  useEffect(() => {
    let active = true;
    const token = sessionToken;
    if (!isLoggedIn || !token) return undefined;
    const customerId = tokenCustomerId();
    const role = tokenRole();
    const request = customerId || role === 'customer'
      ? customerAuthService.me()
      : orgAccessService.me();
    request.then((account) => {
      if (!active) return;
      const restoredRole = customerId ? 'customer' : account.role;
      setUser({ ...account, id: customerId || account.id, role: restoredRole });
      setAuthReady(true);
    }).catch((error) => {
      if (!active) return;
      if (error.status === 401) {
        sessionStorage.removeItem('authToken');
        setSessionToken('');
        setIsLoggedIn(false);
        setUser(null);
        setAuthError('');
      } else setAuthError('Your account could not be verified right now. Retry after the identity service is available.');
      setAuthReady(true);
      // Keep the session token during a temporary service outage; the account
      // can be loaded again from its database after the service recovers.
    });
    return () => { active = false; };
  }, [isLoggedIn, sessionToken]);
  useEffect(() => {
    if (user?.role !== 'location-admin') return undefined;
    let active = true;
    getStoreProducts().then((response) => {
      if (!active) return;
      const productsById = new Map(catalogProducts.map((product) => [String(product.productId || product.id), product]));
      const mappings = adaptStoreProductList(response || [])
        .filter((mapping) => mapping.available !== false)
        .map((mapping) => ({ ...mapping, product: mapping.product || productsById.get(String(mapping.productId)) || null }));
      setCatalogStoreProducts(mappings);
      setCatalogError(null);
    }).catch((error) => {
      if (!active) return;
      setCatalogError(error.message || 'Location product mappings could not be loaded. Please retry.');
    });
    return () => { active = false; };
  }, [user?.role, user?.id, catalogProducts]);
  useEffect(() => {
    const token = sessionStorage.getItem('authToken');
    if (!isLoggedIn || !isCustomerSession({ role: user?.role, tokenCustomerId: tokenCustomerId() }) || !token || token.startsWith('local-')) return;
    customerProfileService.addresses().then((items) => {
      const mapped = items.map((item) => ({ ...item, isDefault: item.defaultAddress, coordinates: item.latitude != null && item.longitude != null ? { lat:item.latitude, lng:item.longitude } : null, manualLocation: item.street ? { ...addressFieldsFromSavedStreet(item.street), city:item.city || '', state:item.state || '', pincode:item.pincode || '' } : null }));
      setAddresses(mapped);
    }).catch((error) => console.warn('Could not load addresses:', error.message));
  }, [isLoggedIn, user?.role]);
  useEffect(() => {
    const token = sessionStorage.getItem('authToken');
    const customerId = activeCustomerId;
    if (!isLoggedIn || !isCustomerSession({ role: user?.role, tokenCustomerId: tokenCustomerId() }) || !token || token.startsWith('local-') || !customerId) return;
    getCustomerOrders(customerId, { expireSession: false }).then((orders) => {
      const seen = new Set();
      const derived = (Array.isArray(orders) ? orders : [])
        .map((order) => orderDeliveryAddress(normalizeOrder(order)))
        .filter(Boolean)
        .sort((a, b) => new Date(b.lastUsedAt || 0) - new Date(a.lastUsedAt || 0))
        .reduce((list, entry) => {
          const key = entry.address.toLowerCase().replace(/\s+/g, ' ');
          if (seen.has(key)) return list;
          seen.add(key);
          list.push({ ...entry, id: `order-address-${list.length}`, type: 'Previous order', fromOrder: true });
          return list;
        }, []);
      setOrderAddresses(derived);
    }).catch((error) => { console.warn('Could not load previous order addresses:', error.message); setOrderAddresses([]); });
  }, [activeCustomerId, isLoggedIn, user?.id, user?.role]);
  const login = (authenticatedUser, token) => {
    cartHydrationRequest.current += 1;
    setCartLoading(false);
    const nextToken = token || sessionStorage.getItem('authToken') || '';
    if (token) sessionStorage.setItem('authToken', token);
    setSessionToken(nextToken);
    const customerId = tokenCustomerId();
    const accountUser = customerId ? { ...authenticatedUser, id: customerId } : authenticatedUser;
    if (isLoggedIn && accountUser?.id !== user?.id) {
      setCartItems(readGuestCartItems());
      setActiveCart(null);
    }
    setWishlistItems(isLoggedIn && accountUser?.id !== user?.id ? [] : wishlistItems);
    setSavedForLater([]);
    setAddresses([]);
    setOrderAddresses([]);
    setUser(accountUser || null);
    setAuthError('');
    setAuthReady(true);
    if (accountUser?.locale) updateLocale(accountUser.locale);
    setIsLoggedIn(true);
  };
  const logout = () => {
    cartHydrationRequest.current += 1;
    setCartLoading(false);
    const token = sessionStorage.getItem('authToken');
    if (token && !token.startsWith('local-')) customerAuthService.logout().catch(() => {});
    setWishlistItems([]); setSavedForLater([]); setAddresses([]); setOrderAddresses([]);
    setIsLoggedIn(false);
    setUser(null);
    setAuthError('');
    setAuthReady(true);
    sessionStorage.removeItem('authToken');
    setSessionToken('');
    setCartItems([]);
    guestCartItemsRef.current = [];
    setActiveCart(null);
  };

  useEffect(() => {
    const expire = () => logout();
    window.addEventListener('customer-session-expired', expire);
    let timer;
    if (isLoggedIn) {
      try {
        const token = sessionToken;
        const claims = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
        timer = setTimeout(expire, Math.max(0, claims.exp * 1000 - Date.now()));
      } catch { timer = setTimeout(expire, 0); }
    }
    return () => { clearTimeout(timer); window.removeEventListener('customer-session-expired', expire); };
  }, [isLoggedIn, sessionToken]);

  const [addedToCartPopup, setAddedToCartPopup] = useState(null);

  const triggerAddedPopup = (item) => {
    setAddedToCartPopup({
      show: true,
      product: item,
      timestamp: Date.now(),
    });
  };

  const closeAddedPopup = () => {
    setAddedToCartPopup(null);
  };

  // eslint-disable-next-line no-unused-vars
  const loadCart = async (scopeProduct) => {
    const scope = cartScopeFor(scopeProduct);
    if (!scope.customerId || !scope.storeId) {
      setActiveCart(null);
      setCartItems(readGuestCartItems());
      setCartUnavailable(false);
      setCartError(scope.customerId ? 'Select a store before using the cart.' : '');
      return null;
    }
    setCartLoading(true);
    try {
      const cart = await getActiveCart(scope);
      return applyCartResponse(cart);
    } catch (error) {
      setActiveCart(null);
      setCartItems([]);
      if (error.status === 404) {
        setCartUnavailable(false);
        setCartError('');
        return null;
      }
      setCartUnavailable(isCartServiceUnavailable(error));
      setCartError(error.message || 'Cart Service is unavailable.');
      return null;
    } finally {
      setCartLoading(false);
    }
  };

  const ensureCart = async (scopeProduct, options = {}) => {
    const scope = cartScopeFor(scopeProduct);
    if (!scope.customerId) throw new Error('Log in to use your cart.');
    if (!scope.storeId) throw new Error('Select a store before using the cart.');
    if (!options.forceRefresh && activeCart?.id && activeCart.customerId === scope.customerId && activeCart.storeId === scope.storeId && activeCart.status === 'ACTIVE') return activeCart;
    try {
      const cart = await getActiveCart(scope);
      if (options.preserveVisibleItems) {
        setActiveCart(cart);
        setCartUnavailable(false);
        setCartError('');
        return cart;
      }
      return applyCartResponse(cart);
    } catch (error) {
      if (error.status !== 404) throw error;
      const cart = await createCart({ customerId: scope.customerId, storeId: scope.storeId });
      if (options.preserveVisibleItems) {
        setActiveCart(cart);
        setCartUnavailable(false);
        setCartError('');
        return cart;
      }
      return applyCartResponse(cart);
    }
  };

  const refreshCartTotal = async (cartId, options = {}) => {
    let cart = await calculateCartTotal(cartId);
    if (!Array.isArray(cart?.items) && !Array.isArray(cart?.cartItems)) cart = await getCart(cartId);
    if (options.mergeStoreItems) return mergeCartResponse(cart);
    return applyCartResponse(cart);
  };

  useEffect(() => {
    const requestId = ++cartHydrationRequest.current;
    const token = sessionStorage.getItem('authToken') || '';
    const customerId = currentCustomerId();
    if (!isLoggedIn || !customerId || !token || token.startsWith('local-')) {
      return undefined;
    }

    const previousHydration = cartHydrationPromise.current;
    const isCurrent = () => requestId === cartHydrationRequest.current;
    const hydrate = async () => {
      // Finish an in-flight guest acknowledgement before a new account or
      // catalog-triggered load reads the same guest storage.
      if (previousHydration) await previousHydration;
      if (!isCurrent()) return;
      setCartLoading(true);
      setCartError('');
      const readGuestItems = () => readGuestCartItems().map((item) => {
        const adapted = adaptCartItem(item);
        return { ...adapted, storeId: adapted.storeId || resolveCartStoreId(adapted) };
      }).filter((item) => item.productId && item.quantity > 0);
      logCartSnapshot('cart.hydration.guest.read', readGuestItems(), 'guest in-memory cart');
      const result = await loadCustomerCart({
        customerId, readGuestItems, isCurrent,
        api: { getActiveCart, getActiveCarts, createCart, addCartItem },
        onGuestItemMigrated: (item) => { guestCartItemsRef.current = guestCartItemsRef.current.filter((entry) => !sameCatalogItem(entry, item)); writeGuestList('cart', guestCartItemsRef.current); },
        persistGuestItems: false,
      });
      if (!result || !isCurrent()) return;
      const { carts, guestItems: failedGuestItems, errors: failures } = result;
      const serverItems = carts.flatMap(cartItemsFromResponse);
      setSavedForLater(carts.flatMap(savedItemsFromResponse));
      logCartSnapshot('cart.hydration.server', serverItems, 'server API');
      logCartSnapshot('cart.hydration.unmigrated-guest', failedGuestItems, 'guest in-memory cart');
      const visibleItems = [...serverItems, ...failedGuestItems];
      const populatedCarts = carts.filter((cart) => cartItemsFromResponse(cart).length > 0);
      setCartItems(visibleItems);
      setActiveCart(populatedCarts[populatedCarts.length - 1] || carts[carts.length - 1] || null);
      setCartUnavailable(failures.some(isCartServiceUnavailable));
      setCartError(failures[0]?.message || (failedGuestItems.length ? 'Some saved items could not be synced. Please retry.' : ''));
    };

    cartHydrationPromise.current = hydrate().catch((error) => {
      if (requestId === cartHydrationRequest.current) {
        setCartUnavailable(isCartServiceUnavailable(error));
        setCartError(error.message || 'Could not load your saved cart.');
      }
    }).finally(() => {
      if (requestId === cartHydrationRequest.current) setCartLoading(false);
    });
    return () => { if (requestId === cartHydrationRequest.current) cartHydrationRequest.current += 1; };
  }, [isLoggedIn, user?.id, catalogStores]); // eslint-disable-line react-hooks/exhaustive-deps

  const addToCart = async (product) => {
    // Serialize every cart mutation before React can disable the controls.
    if (cartMutationPending.current) return false;
    cartMutationPending.current = true;
    setCartLoading(true);
    setCartError('');
    let rollbackCartItems = null;
    try {
      const itemPayload = buildCartItem(product);
      if (!itemPayload) throw new Error('This product is not ready to add. Please reload it.');
      if (!Number.isFinite(itemPayload.unitPrice) || itemPayload.unitPrice < 0) throw new Error('This product has an invalid price.');
      if (isLoggedIn && !currentCustomerId()) throw new Error('Your customer session is incomplete. Please sign in again.');
      logCartDiagnostic('cart.add.explicit', {
        storeId: itemPayload.storeId,
        productId: itemPayload.productId,
        variantId: itemPayload.variantId,
        quantity: 1,
        source: isLoggedIn ? 'server API' : 'guest in-memory cart',
      });
      if (isLoggedIn && currentCustomerId()) {
        itemPayload.storeId = resolveCartStoreId(itemPayload);
        if (!itemPayload.storeId) throw new Error('Select a store before using the cart.');
        // Keep the catalog response snappy: immediately reflect the add in the
        // UI while the cart service confirms it in the background.
        rollbackCartItems = cartItems;
        setCartItems((current) => {
          const existingIndex = current.findIndex((item) => sameCatalogItem(item, itemPayload));
          if (existingIndex < 0) return [...current, adaptCartItem({ ...itemPayload, quantity: 1, totalPrice: itemPayload.unitPrice })];
          return current.map((item, index) => index === existingIndex
            ? adaptCartItem({ ...item, quantity: Number(item.quantity || 0) + 1, totalPrice: Number(item.unitPrice || item.price || 0) * (Number(item.quantity || 0) + 1) })
            : item);
        });
        let cart = await ensureCart(itemPayload, { preserveVisibleItems: true });
        const guestItems = readGuestCartItems().map(adaptCartItem);
        if (guestItems.some(item => item.storeId === cart.storeId)) {
          await migrateGuestCart(cart, guestItems, addCartItem, sessionStorage, () => true, (item) => { guestCartItemsRef.current = guestCartItemsRef.current.filter((entry) => !sameCatalogItem(entry, item)); writeGuestList('cart', guestCartItemsRef.current); }, false);
          cart = await getActiveCart({ customerId: currentCustomerId(), storeId: itemPayload.storeId });
        }
        const mutation = planCartLineMutation([...cartItemsFromResponse(cart), ...rollbackCartItems], itemPayload, 1, cart.id);
        const nextQuantity = mutation.quantity;
        logCartDiagnostic(`cart.add.plan.${mutation.type}`, {
          storeId: itemPayload.storeId,
          productId: itemPayload.productId,
          variantId: itemPayload.variantId,
          cartItemId: mutation.line?.id,
          quantity: nextQuantity,
          source: 'server API',
        });
        if (mutation.type === 'update') {
          cart = await updateCartItem(cart.id, mutation.line.id, { quantity: nextQuantity });
        } else {
          cart = await addCartItem(cart.id, {
            productId: itemPayload.productId,
            variantId: itemPayload.variantId,
            productName: itemPayload.productName,
            quantity: 1,
            unitPrice: itemPayload.unitPrice,
          });
        }
        // The item mutation response is usually already the updated cart.
        // Apply it immediately, and recalculate totals without blocking the
        // add-to-cart acknowledgement.
        if (Array.isArray(cart?.items) || Array.isArray(cart?.cartItems)) mergeCartResponse(cart);
        calculateCartTotal(cart.id).then((updatedCart) => {
          if (Array.isArray(updatedCart?.items) || Array.isArray(updatedCart?.cartItems)) mergeCartResponse(updatedCart);
        }).catch(() => {});
      } else {
        upsertGuestCartItem(itemPayload);
      }
      triggerAddedPopup(itemPayload);
      return true;
    } catch (error) {
      if (rollbackCartItems) setCartItems(rollbackCartItems);
      setCartUnavailable(isCartServiceUnavailable(error));
      setCartError(error.message || 'Could not add this product to your cart.');
      return false;
    } finally {
      cartMutationPending.current = false;
      setCartLoading(false);
    }
  };

  const updateQuantity = async (productId, variantId, delta, storeId = '') => {
    if (cartMutationPending.current) return false;
    const match = { productId, variantId, storeId };
    const current = cartItems.find((item) => sameCatalogItem(item, match));
    const nextQuantity = Number(current?.quantity || 0) + Number(delta || 0);
    logCartDiagnostic('cart.quantity.change', {
      storeId: current?.storeId || storeId,
      productId,
      variantId,
      cartItemId: current?.id,
      quantity: nextQuantity,
      source: isLoggedIn && current?.cartId ? 'server API' : 'guest in-memory cart',
    });
    if (!isLoggedIn || !current?.cartId) {
      logCartSnapshot('guest.quantity.before', cartItems, 'guest in-memory cart');
      applyGuestCartItems(cartItems.flatMap((item) => {
        if (!sameCatalogItem(item, match)) return [item];
        return nextQuantity > 0 ? [{ ...item, quantity: nextQuantity, totalPrice: Number(item.unitPrice || item.price || 0) * nextQuantity }] : [];
      }));
      logCartSnapshot('guest.quantity.after', readGuestCartItems().map(adaptCartItem), 'guest in-memory cart');
      return true;
    }
    const cartId = current.cartId;
    if (!cartId || !current?.id) return;
    cartMutationPending.current = true;
    setCartLoading(true);
    try {
      if (isLoggedIn && currentCustomerId() && Number(delta) > 0) {
        await validateCheckoutAvailability([{ storeId: current.storeId, items: [{ ...current, quantity: nextQuantity }] }], getPublicInventoryAvailability);
      }
      setCartError('');
      if (nextQuantity <= 0) {
        await removeCartItem(cartId, current.id);
      } else {
        await updateCartItem(cartId, current.id, { quantity: nextQuantity });
      }
      await refreshCartTotal(cartId, { mergeStoreItems: true });
    } catch (error) {
      setCartUnavailable(isCartServiceUnavailable(error));
      setCartError(error.message || 'Cart Service is unavailable.');
      return false;
    } finally {
      cartMutationPending.current = false;
      setCartLoading(false);
    }
    return true;
  };

  const removeFromCart = async (productId, variantId, storeId = '') => {
    if (cartMutationPending.current) return false;
    const match = { productId, variantId, storeId };
    const current = cartItems.find((item) => sameCatalogItem(item, match));
    logCartDiagnostic('cart.remove', {
      storeId: current?.storeId || storeId,
      productId,
      variantId,
      cartItemId: current?.id,
      quantity: current?.quantity,
      source: isLoggedIn && current?.cartId ? 'server API' : 'guest in-memory cart',
    });
    if (!isLoggedIn || !current?.cartId) {
      logCartSnapshot('guest.remove.before', cartItems, 'guest in-memory cart');
      applyGuestCartItems(cartItems.filter((item) => !sameCatalogItem(item, match)));
      logCartSnapshot('guest.remove.after', readGuestCartItems().map(adaptCartItem), 'guest in-memory cart');
      return true;
    }
    const cartId = current.cartId;
    if (!cartId || !current?.id) return;
    cartMutationPending.current = true;
    setCartLoading(true);
    try {
      await removeCartItem(cartId, current.id);
      await refreshCartTotal(cartId, { mergeStoreItems: true });
    } catch (error) {
      setCartUnavailable(isCartServiceUnavailable(error));
      setCartError(error.message || 'Cart Service is unavailable.');
      return false;
    } finally {
      cartMutationPending.current = false;
      setCartLoading(false);
    }
    return true;
  };

  const clearCart = async () => {
    if (cartMutationPending.current) return false;
    if (!isLoggedIn || cartItems.every((item) => !item.cartId || item.cartId === GUEST_CART_ID)) {
      logCartSnapshot('guest.clear.before', cartItems, 'guest in-memory cart');
      applyGuestCartItems([]);
      logCartSnapshot('guest.clear.after', [], 'guest in-memory cart');
      return true;
    }
    const cartIds = [...new Set(cartItems.map((item) => item.cartId).filter((id) => id && id !== GUEST_CART_ID))];
    if (!cartIds.length) {
      applyGuestCartItems([]);
      return true;
    }
    cartMutationPending.current = true;
    setCartLoading(true);
    try {
      const results = await Promise.allSettled(cartIds.map((cartId) => clearCartItems(cartId)));
      const clearedCartIds = cartIds.filter((_, index) => results[index].status === 'fulfilled');
      setCartItems((items) => items.filter((item) => !clearedCartIds.includes(item.cartId)));
      if (clearedCartIds.length === cartIds.length) {
        guestCartItemsRef.current = [];
        writeGuestList('cart', []);
        setCartItems([]);
        setActiveCart(null);
        setCartError('');
        setCartUnavailable(false);
        return true;
      }
      const failure = results.find((result) => result.status === 'rejected')?.reason;
      setCartUnavailable(isCartServiceUnavailable(failure));
      setCartError(failure?.message || 'Some store carts could not be cleared.');
      return false;
    } catch (error) {
      setCartUnavailable(isCartServiceUnavailable(error));
      setCartError(error.message || 'Cart Service is unavailable.');
      return false;
    } finally {
      cartMutationPending.current = false;
      setCartLoading(false);
    }
  };
  const clearCartAfterCheckout = () => {
    // A successfully claimed checkout cart is immutable on the server. Clear
    // the local cart view after order creation without sending DELETE against
    // that CHECKED_OUT cart.
    // Invalidate any cart hydration that started before order confirmation so
    // its late response cannot repopulate the completed cart in this tab.
    cartHydrationRequest.current += 1;
    guestCartItemsRef.current = [];
    writeGuestList('cart', []);
    setCartItems([]);
    setActiveCart(null);
    setCartError('');
    setCartUnavailable(false);
    return true;
  };
  const toggleWishlist = (product) => setWishlistItems((items) => {
    const itemPayload = buildCartItem(product);
    if (!itemPayload) return items;
    const exists = items.some((item) => sameCatalogItem(item, itemPayload));
    return exists ? items.filter((item) => !sameCatalogItem(item, itemPayload)) : [...items, itemPayload];
  });
  const moveWishlistToCart = async (product) => {
    const added = await addToCart(product);
    if (!added) return false;
    const itemPayload = buildCartItem(product);
    setWishlistItems((items) => items.filter((item) => !sameCatalogItem(item, itemPayload)));
    return true;
  };
  const saveItemForLater = async (product) => {
    const itemPayload = adaptCartItem(product);
    if (!itemPayload?.productId) return;
    if (isLoggedIn && itemPayload.cartId && itemPayload.id && itemPayload.id !== GUEST_CART_ID) {
      try {
        mergeCartResponse(await saveCartItemForLater(itemPayload.cartId, itemPayload.id));
        return true;
      } catch (error) {
        setCartError(error.message || 'Could not save this item for later.');
        return false;
      }
    }
    const removed = await removeFromCart(itemPayload.productId, itemPayload.variantId, itemPayload.storeId);
    if (!removed) return false;
    setSavedForLater((items) => {
      const existingIndex = items.findIndex((item) => sameCatalogItem(item, itemPayload));
      if (existingIndex < 0) return [...items, itemPayload];
      return items.map((item, index) => index === existingIndex ? { ...item, ...itemPayload } : item);
    });
    return true;
  };
  const removeSavedForLater = async (product) => {
    const itemPayload = adaptCartItem(product);
    if (!itemPayload?.productId) return;
    if (isLoggedIn && itemPayload.cartId && itemPayload.id && itemPayload.id !== GUEST_CART_ID) {
      try {
        // The cart API's DELETE route addresses active cart lines only. A saved
        // item has its own state; remove it with the saved-for-later operation.
        mergeCartResponse(await removeSavedCartItemForLater(itemPayload.cartId, itemPayload.id));
        return true;
      } catch (error) {
        setCartError(error.message || 'Could not remove this saved item.');
        return false;
      }
    }
    setSavedForLater((items) => items.filter((item) => !sameCatalogItem(item, itemPayload)));
    return true;
  };
  const restoreSavedItem = async (product) => {
    if (cartMutationPending.current) return false;
    const itemPayload = adaptCartItem(product);
    if (!itemPayload?.productId) return;
    const quantity = Math.max(1, Number(itemPayload.quantity || 1));
    if (isLoggedIn && itemPayload.cartId && itemPayload.id && itemPayload.id !== GUEST_CART_ID) {
      try {
        mergeCartResponse(await moveSavedCartItemToCart(itemPayload.cartId, itemPayload.id));
        return true;
      } catch (error) {
        setCartError(error.message || 'Could not move item back to cart.');
        return false;
      }
    }
    if (!isLoggedIn || activeCart?.id === GUEST_CART_ID) {
      const items = readGuestCartItems().map(adaptCartItem);
      const existingIndex = items.findIndex((item) => sameCatalogItem(item, itemPayload));
      const nextItems = [...items];
      if (existingIndex >= 0) {
        const current = nextItems[existingIndex];
        const nextQuantity = Number(current.quantity || 0) + quantity;
        nextItems[existingIndex] = { ...current, quantity: nextQuantity, totalPrice: Number(current.unitPrice || current.price || 0) * nextQuantity };
      } else {
        nextItems.push({ ...itemPayload, quantity, totalPrice: Number(itemPayload.unitPrice || itemPayload.price || 0) * quantity });
      }
      applyGuestCartItems(nextItems);
      setSavedForLater((items) => items.filter((item) => !sameCatalogItem(item, itemPayload)));
      return true;
    }
    cartMutationPending.current = true;
    setCartLoading(true);
    try {
      itemPayload.storeId = resolveCartStoreId(itemPayload);
      const cart = await ensureCart(itemPayload, { preserveVisibleItems: true, forceRefresh: true });
      const guestItems = readGuestCartItems().map(adaptCartItem);
      if (guestItems.some((item) => item.storeId === cart.storeId)) {
        await migrateGuestCart(cart, guestItems, addCartItem, sessionStorage, () => true, (item) => { guestCartItemsRef.current = guestCartItemsRef.current.filter((entry) => !sameCatalogItem(entry, item)); writeGuestList('cart', guestCartItemsRef.current); }, false);
      }
      const latestCart = await getActiveCart({ customerId: currentCustomerId(), storeId: cart.storeId });
      const mutation = planCartLineMutation(cartItemsFromResponse(latestCart), itemPayload, quantity, latestCart.id);
      if (mutation.type === 'update') await updateCartItem(latestCart.id, mutation.line.id, { quantity: mutation.quantity });
      else await addCartItem(latestCart.id, {
        productId: itemPayload.productId,
        variantId: itemPayload.variantId,
        productName: itemPayload.productName,
        quantity,
        unitPrice: itemPayload.unitPrice,
      });
      await refreshCartTotal(latestCart.id, { mergeStoreItems: true });
      setSavedForLater((items) => items.filter((item) => !sameCatalogItem(item, itemPayload)));
      return true;
    } catch (error) {
      setCartUnavailable(isCartServiceUnavailable(error));
      setCartError(error.message || 'Could not move item back to cart.');
      return false;
    } finally {
      cartMutationPending.current = false;
      setCartLoading(false);
    }
  };
  const addAddress = async (address) => {
    const duplicate = addresses.find((item) => cleanLocationText(item.address).toLowerCase() === cleanLocationText(address.address).toLowerCase());
    if (duplicate) throw new Error('This address is already saved. Choose it from your saved addresses or edit it.');
    const saved = await customerProfileService.createAddress(address);
    const next = { ...saved, isDefault:Boolean(saved.defaultAddress ?? address.isDefault), coordinates:saved.latitude != null ? {lat:saved.latitude,lng:saved.longitude}:null, manualLocation:saved.street?{...addressFieldsFromSavedStreet(saved.street),city:saved.city||'',state:saved.state||'',pincode:saved.pincode||''}:null };
    setAddresses((items) => [...items.map((item)=>({...item,isDefault:next.isDefault ? false : item.isDefault})),next]);
    setDeliveryAddress(next.address);
    return next;
  };
  const deleteAddress = async (id) => { await customerProfileService.deleteAddress(id); const remaining=addresses.filter((item)=>item.id!==id); if(remaining.length&&!remaining.some((item)=>item.isDefault))remaining[0]={...remaining[0],isDefault:true}; setAddresses(remaining); setDeliveryAddress((remaining.find((item)=>item.isDefault)||remaining[0])?.address||''); };
  const setDefaultAddress = async (id) => { const saved=await customerProfileService.setDefaultAddress(id); setAddresses((items)=>items.map((item)=>({...item,isDefault:item.id===id}))); setDeliveryAddress(saved.address); };
  const updateAddress = async (id,address) => { const saved=await customerProfileService.updateAddress(id,{...address,isDefault:addresses.find((item)=>item.id===id)?.isDefault}); const next={...saved,isDefault:saved.defaultAddress,coordinates:saved.latitude!=null?{lat:saved.latitude,lng:saved.longitude}:null,manualLocation:saved.street?{...addressFieldsFromSavedStreet(saved.street),city:saved.city||'',state:saved.state||'',pincode:saved.pincode||''}:null}; setAddresses((items)=>items.map((item)=>item.id===id?next:item)); if(next.isDefault)setDeliveryAddress(next.address); return next; };

  const [locale, setLocale] = useState(() => ({ language:readLanguage(), currency:'INR', timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone }));
  const updateLocale = (next) => {
    const value = { ...locale, ...next, language: normalizeLanguage(next.language || locale.language) };
    setLocale(value);
    persistLanguage(null,value.language);
    document.documentElement.lang = languageCode(value.language);
  };
  const t = (key, values) => translate(locale.language, key, values);
  const formatCurrency = (amount) => cleanDisplayText(new Intl.NumberFormat(locale.language === 'Hindi' ? 'hi-IN' : locale.language === 'Telugu' ? 'te-IN' : 'en-IN', { style:'currency',currency:locale.currency }).format(Number(amount)));
  const formatDateTime = (value, options = {}) => new Intl.DateTimeFormat(locale.language === 'Hindi' ? 'hi-IN' : locale.language === 'Telugu' ? 'te-IN' : 'en-IN', { timeZone:locale.timeZone, ...options }).format(new Date(value));

  const openCart = () => setIsCartOpen(true);
  const closeCart = () => setIsCartOpen(false);

  const saveSelectedLocation = (value) => {
    const next = {
      ...value,
      title: cleanLocationText(value.title),
      city: cleanLocationText(value.city),
      address: cleanLocationText(value.address),
      pincode: cleanLocationText(value.pincode),
    };
    const locationAddress = next.addressUnresolved ? '' : cleanLocationText(next.address || [next.title && next.title !== next.city ? next.title : '', next.city].filter(Boolean).join(', '));
    storeSelectedLocation(next);
    setSelectedLocation(next);
    setUserCity(locationAddress || cleanLocationText([next.title && next.title !== next.city ? next.title : '', next.city].filter(Boolean).join(', ')));
    setDeliveryAddress(locationAddress);
    // A selected delivery point is temporary UI state. Saved addresses are
    // created only through Customer Profile Service and persisted in MySQL.
    setShowLocationModal(false);
  };

  const clearSelectedLocation = () => {
    resetSelectedLocation();
    setSelectedLocation(null);
    setUserCity('');
    setDeliveryAddress('');
    setShowLocationModal(false);
  };
  const selectStore = (store) => setSelectedStoreId(String(store?.id || store || ''));
  return (
    <AppContext.Provider
      value={{
        isLoggedIn,
        authReady,
        authError,
        user,
        setUser,
        login,
        logout,
        cartCount,
        cartItems,
        activeCart,
        cartTotal,
        cartLoading,
        cartError,
        cartUnavailable,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        clearCartAfterCheckout,
        catalogProducts,
        catalogStoreProducts,
        catalogCategories,
        catalogBanners,
        catalogStores,
        updateCatalogStore,
        removeCatalogStore,
        catalogLoading,
        catalogError,
        loadCatalog,
        loadCatalogProducts,
        loadCategoryProducts,
        resolveProductIdentity,
        sameCatalogItem,
        catalogItemKey,
        wishlistItems,
        toggleWishlist,
        moveWishlistToCart,
        savedForLater,
        saveItemForLater,
        restoreSavedItem,
        removeSavedForLater,
        addresses,
        orderAddresses,
        addAddress,
        deleteAddress,
        setDefaultAddress,
        updateAddress,
        addedToCartPopup,
        triggerAddedPopup,
        closeAddedPopup,
        isCartOpen,
        openCart,
        closeCart,
        selectedCategory,
        setSelectedCategory,
        selectedProduct,
        setSelectedProduct,
        userCity,
        setUserCity,
        homeSearchQuery,
        setHomeSearchQuery,
        deliveryAddress,
        setDeliveryAddress,
        showLocationModal,
        setShowLocationModal,
        selectedLocation,
        selectedStoreId,
        selectStore,
        deliveryMode,
        setDeliveryMode,
        saveSelectedLocation,
        clearSelectedLocation,
        locale,
        updateLocale,
        t,
        formatCurrency,
        formatDateTime,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};



