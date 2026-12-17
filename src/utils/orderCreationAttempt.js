import { createUuid } from './uuid.js';

export const createOrderAttempt = async (data, send, storage = sessionStorage) => {
  const slot = `order-attempt:${data.customerId}:${data.storeId}`;
  const saved = JSON.parse(storage.getItem(slot) || 'null');
  // Checkout may regenerate its synthetic cart UUID after a lost response.
  // Preserve the original request while its outcome remains unresolved.
  const body = JSON.stringify(saved ? { ...data, cartId: JSON.parse(saved.body).cartId } : data);
  if (saved && saved.body !== body) {
    // Reconcile the unknown earlier request using its original idempotency key.
    // This never submits the newly edited cart. A definitive rejection frees
    // the slot; a lost response keeps it for another safe reconciliation.
    try {
      await send(saved.body, saved.key);
      storage.removeItem(slot);
      const error = new Error('The earlier checkout was recovered. Check Orders before starting a fresh checkout.');
      error.status = 409;
      throw error;
    } catch (error) {
      if (Number.isFinite(Number(error?.status)) && Number(error.status) < 500) {
        storage.removeItem(slot);
        if (error.status === 409 && /earlier checkout was recovered/i.test(error.message)) throw error;
        const resolved = new Error('The previous checkout was rejected. Your current cart is ready; select Place Order again to retry.');
        resolved.status = 409;
        throw resolved;
      }
      throw error;
    }
  }
  const attempt = saved || { body, key: createUuid() };
  // Persist before sending: a lost response or page reload must reuse the key.
  storage.setItem(slot, JSON.stringify(attempt));
  let result;
  try { result = await send(body, attempt.key); }
  catch (error) {
    // Keep the key only when the server outcome is unknown (network/5xx).
    // Any explicit client response, including 409, is a definitive rejection
    // and must not block future orders with changed contents.
    if (Number.isFinite(Number(error?.status)) && Number(error.status) < 500) storage.removeItem(slot);
    throw error;
  }
  storage.removeItem(slot);
  return result;
};

export const retrySavedOrderAttempt = async (customerId, storeId, send, storage = sessionStorage) => {
  const slot = `order-attempt:${customerId}:${storeId}`;
  const saved = JSON.parse(storage.getItem(slot) || 'null');
  if (!saved?.body || !saved?.key) throw new Error('There is no saved order attempt to retry.');

  const request = JSON.parse(saved.body);
  if (request.customerId !== customerId || request.storeId !== storeId) {
    throw new Error('The saved checkout does not match the current customer and store.');
  }

  let result;
  try { result = await send(saved.body, saved.key); }
  catch (error) {
    if (Number.isFinite(Number(error?.status)) && Number(error.status) < 500) storage.removeItem(slot);
    throw error;
  }
  storage.removeItem(slot);
  return result;
};

export const clearOrderAttempt = (customerId, storeId, storage = sessionStorage) => {
  storage.removeItem(`order-attempt:${customerId}:${storeId}`);
};
