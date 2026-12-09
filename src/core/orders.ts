import { clearCart, summarizeCart } from '../cart/cart';
import { store } from '../data/store';
import { adjustStock, getProduct } from './catalog';
import { conflict, notFound } from './errors';
import { sendMail } from './mailer';
import { formatEuro } from './money';
import type { Order } from './types';
import { getUser } from './users';

export function createOrder(userId: string): Order {
  const cart = summarizeCart(userId);
  if (cart.items.length === 0) throw conflict('Il carrello è vuoto');

  // Prima si controlla tutto, poi si preleva: l'ordine passa intero o non passa.
  for (const line of cart.items) {
    const product = getProduct(line.productId);
    if (product.stock < line.quantity) {
      throw conflict(`Disponibilità insufficiente per ${product.name}`);
    }
  }
  for (const line of cart.items) adjustStock(line.productId, -line.quantity);

  const order: Order = {
    id: `ord_${store.nextOrderNumber++}`,
    userId,
    items: cart.items.map(({ productId, name, unitPriceCents, quantity }) => ({
      productId,
      name,
      unitPriceCents,
      quantity,
    })),
    subtotalCents: cart.subtotalCents,
    discountCents: cart.discountCents,
    shippingCents: cart.shippingCents,
    totalCents: cart.totalCents,
    couponCode: cart.couponCode,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  store.orders.push(order);
  clearCart(userId);
  return order;
}

export function listOrders(userId: string): Order[] {
  return store.orders
    .filter((order) => order.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Un ordine di un altro utente risponde come se non esistesse. */
export function getOrderForUser(userId: string, orderId: string): Order {
  const order = store.orders.find(
    (candidate) => candidate.id === orderId && candidate.userId === userId,
  );
  if (!order) throw notFound(`Ordine ${orderId} non trovato`);
  return order;
}

export function payOrder(userId: string, orderId: string): Order {
  const order = getOrderForUser(userId, orderId);
  if (order.status !== 'pending') {
    throw conflict(`L'ordine ${order.id} non è in attesa di pagamento (stato: ${order.status})`);
  }
  order.status = 'paid';
  order.paidAt = new Date().toISOString();

  const user = getUser(userId);
  sendMail({
    to: user.email,
    subject: `Pagamento ricevuto per l'ordine ${order.id}`,
    text: `Ciao ${user.name}, abbiamo ricevuto ${formatEuro(order.totalCents)}. Grazie!`,
  });
  return order;
}
