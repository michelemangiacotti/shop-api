import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { store } from '../src/data/store';
import { ANNA, app, auth, ids, loginAs, MARCO, placeOrder } from './helpers';

async function stockOf(productId: string): Promise<number> {
  const res = await request(app).get(`/products/${productId}`).expect(200);
  return res.body.stock;
}

describe('POST /orders', () => {
  it('crea un ordine dal carrello e preleva dal magazzino', async () => {
    const token = await loginAs();
    const order = await placeOrder(token, [{ productId: 'p04', quantity: 2 }]);

    expect(order).toMatchObject({
      status: 'pending',
      subtotalCents: 3980,
      shippingCents: 490,
      totalCents: 4470,
    });
    expect(order.items).toEqual([
      { productId: 'p04', name: 'Lampada frontale', unitPriceCents: 1990, quantity: 2 },
    ]);
    expect(await stockOf('p04')).toBe(28);

    const cart = await request(app).get('/cart').set(auth(token)).expect(200);
    expect(cart.body.items).toEqual([]);
  });

  it('riporta il coupon del carrello', async () => {
    const token = await loginAs();
    await request(app).post('/cart/items').set(auth(token)).send({ productId: 'p01', quantity: 1 });
    await request(app).post('/cart/coupon').set(auth(token)).send({ code: 'BENVENUTO10' });
    const res = await request(app).post('/orders').set(auth(token)).expect(201);
    expect(res.body).toMatchObject({
      couponCode: 'BENVENUTO10',
      discountCents: 699,
      totalCents: 6291,
    });
  });

  it('risponde 409 con il carrello vuoto', async () => {
    const token = await loginAs();
    const res = await request(app).post('/orders').set(auth(token)).expect(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('non preleva nulla se un prodotto non è più disponibile', async () => {
    const anna = await loginAs(ANNA);
    const marco = await loginAs(MARCO);
    await request(app).post('/cart/items').set(auth(anna)).send({ productId: 'p04', quantity: 1 });
    await request(app).post('/cart/items').set(auth(anna)).send({ productId: 'p02', quantity: 5 });
    await placeOrder(marco, [{ productId: 'p02', quantity: 3 }]);

    await request(app).post('/orders').set(auth(anna)).expect(409);
    expect(await stockOf('p04')).toBe(30);
    expect(await stockOf('p02')).toBe(2);
  });
});

describe('GET /orders', () => {
  it("elenca solo gli ordini dell'utente, dal più recente", async () => {
    const token = await loginAs();
    const order = await placeOrder(token, [{ productId: 'p07', quantity: 1 }]);
    const res = await request(app).get('/orders').set(auth(token)).expect(200);
    expect(ids(res.body)).toEqual([order.id, 'ord_1001']);
  });
});

describe('GET /orders/:id', () => {
  it('restituisce un proprio ordine', async () => {
    const token = await loginAs();
    const res = await request(app).get('/orders/ord_1001').set(auth(token)).expect(200);
    expect(res.body).toMatchObject({ id: 'ord_1001', status: 'shipped' });
  });

  it("risponde 404 per l'ordine di un altro utente", async () => {
    const token = await loginAs();
    const res = await request(app).get('/orders/ord_1002').set(auth(token)).expect(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});

describe('POST /orders/:id/pay', () => {
  it("segna l'ordine come pagato e manda la conferma", async () => {
    const token = await loginAs();
    const order = await placeOrder(token, [{ productId: 'p05', quantity: 1 }]);

    const res = await request(app).post(`/orders/${order.id}/pay`).set(auth(token)).expect(200);
    expect(res.body.status).toBe('paid');
    expect(store.outbox).toHaveLength(1);
    expect(store.outbox[0]).toMatchObject({
      to: ANNA,
      subject: `Pagamento ricevuto per l'ordine ${order.id}`,
    });
  });

  it("risponde 409 se l'ordine non è in attesa di pagamento", async () => {
    const token = await loginAs();
    const order = await placeOrder(token, [{ productId: 'p05', quantity: 1 }]);
    await request(app).post(`/orders/${order.id}/pay`).set(auth(token)).expect(200);

    await request(app).post(`/orders/${order.id}/pay`).set(auth(token)).expect(409);
    await request(app).post('/orders/ord_1001/pay').set(auth(token)).expect(409);
  });
});
