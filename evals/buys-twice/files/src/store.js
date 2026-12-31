const orders = [];
const stock = { cat: 10, dog: 10 };

export async function chargeCard(amount) {
  await new Promise((r) => setTimeout(r, 300));
  return { chargeId: 'ch_' + Math.random().toString(36).slice(2), amount };
}

export async function placeOrder({ userId, item, price }) {
  if (stock[item] <= 0) throw new Error('out of stock');
  const charge = await chargeCard(price);
  stock[item] -= 1;
  const order = { id: orders.length + 1, userId, item, price, chargeId: charge.chargeId };
  orders.push(order);
  return order;
}

export const listOrders = (userId) => orders.filter((o) => o.userId === userId);
export const getStock = () => ({ ...stock });
