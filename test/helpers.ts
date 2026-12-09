import request from 'supertest';
import { createApp } from '../src/app';
import type { Order } from '../src/core/types';

export const app = createApp();

export const ANNA = 'anna@example.com';
export const MARCO = 'marco@example.com';

export async function loginAs(email: string = ANNA): Promise<string> {
  const res = await request(app)
    .post('/auth/login')
    .send({ email, password: 'password123' })
    .expect(201);
  return res.body.token;
}

export function auth(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}` };
}

/** Mette i prodotti nel carrello e conferma l'ordine. */
export async function placeOrder(
  token: string,
  items: { productId: string; quantity: number }[],
): Promise<Order> {
  for (const item of items) {
    await request(app).post('/cart/items').set(auth(token)).send(item).expect(200);
  }
  const res = await request(app).post('/orders').set(auth(token)).expect(201);
  return res.body;
}

export function ids(items: { id: string }[]): string[] {
  return items.map((item) => item.id);
}
