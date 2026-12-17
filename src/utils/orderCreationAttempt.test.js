import test from 'node:test';
import assert from 'node:assert/strict';
import { createOrderAttempt } from './orderCreationAttempt.js';

const memory = () => {
  const values = new Map();
  return { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
};
test('lost response retains the same order key across retries', async () => {
  const storage = memory();
  const data = { customerId: 'customer', cartId: 'cart', storeId: 'store', items: [1] };
  let original;
  await assert.rejects(createOrderAttempt(data, async (_body, key) => { original = key; throw new Error('timeout'); }, storage));
  await createOrderAttempt({ ...data, cartId: 'regenerated-cart' }, async (body, key) => { assert.equal(key, original); assert.equal(JSON.parse(body).cartId, 'cart'); return { id: 'order' }; }, storage);
  assert.equal(storage.getItem('order-attempt:customer:store'), undefined);
});

test('changed cart reconciles old request without submitting new contents, then releases stale attempt on conflict', async () => {
  const storage = memory();
  const original = { customerId: 'customer', cartId: 'old-cart', storeId: 'store', items: [1] };
  await assert.rejects(createOrderAttempt(original, async () => { throw new Error('timeout'); }, storage));
  let sentBody;
  await assert.rejects(createOrderAttempt({ ...original, cartId: 'new-cart', items: [2] }, async (body) => {
    sentBody = JSON.parse(body);
    const error = new Error('cart already consumed'); error.status = 409; throw error;
  }, storage), /previous checkout was rejected/i);
  assert.deepEqual(sentBody, original);
  assert.equal(storage.getItem('order-attempt:customer:store'), undefined);
  await createOrderAttempt({ ...original, cartId: 'new-cart', items: [2] }, async (body) => {
    assert.deepEqual(JSON.parse(body), { ...original, cartId: 'new-cart', items: [2] });
    return { id: 'fresh-order' };
  }, storage);
});

test('explicit conflict clears a rejected order attempt so a new cart can check out', async () => {
  const storage = memory();
  const data = { customerId: 'customer', cartId: 'old-cart', storeId: 'store', items: [1] };
  await assert.rejects(createOrderAttempt(data, async () => { const error = new Error('Conflict'); error.status = 409; throw error; }, storage));
  assert.equal(storage.getItem('order-attempt:customer:store'), undefined);
  await createOrderAttempt({ ...data, cartId: 'fresh-cart', items: [2] }, async (body) => {
    assert.equal(JSON.parse(body).cartId, 'fresh-cart');
    return { id: 'new-order' };
  }, storage);
});
