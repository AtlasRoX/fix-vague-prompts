import test from 'node:test';
import assert from 'node:assert/strict';
import { placeOrder, listOrders } from './src/store.js';

test('placing an order stores it', async () => {
  const order = await placeOrder({ userId: 't1', item: 'dog', price: 5 });
  assert.equal(listOrders('t1').length, 1);
  assert.equal(order.item, 'dog');
});
