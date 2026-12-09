import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app, auth, loginAs, MARCO } from './helpers';

async function addToCart(token: string, productId: string, quantity: number) {
  return request(app).post('/cart/items').set(auth(token)).send({ productId, quantity });
}

describe('carrello', () => {
  it('parte vuoto', async () => {
    const token = await loginAs();
    const res = await request(app).get('/cart').set(auth(token)).expect(200);
    expect(res.body).toMatchObject({
      items: [],
      subtotalCents: 0,
      shippingCents: 0,
      totalCents: 0,
    });
  });

  it('calcola subtotale e spedizione', async () => {
    const token = await loginAs();
    const res = await addToCart(token, 'p04', 2);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      subtotalCents: 3980,
      discountCents: 0,
      shippingCents: 490,
      totalCents: 4470,
    });
  });

  it('somma le quantità dello stesso prodotto', async () => {
    const token = await loginAs();
    await addToCart(token, 'p07', 1);
    const res = await addToCart(token, 'p07', 2);
    expect(res.body.items).toEqual([
      {
        productId: 'p07',
        name: 'Tazza smaltata',
        unitPriceCents: 990,
        quantity: 3,
        lineTotalCents: 2970,
      },
    ]);
  });

  it('non fa pagare la spedizione da 50 € in su', async () => {
    const token = await loginAs();
    const res = await addToCart(token, 'p01', 1);
    expect(res.body).toMatchObject({ subtotalCents: 6990, shippingCents: 0, totalCents: 6990 });
  });

  it('risponde 409 se la quantità supera la disponibilità', async () => {
    const token = await loginAs();
    expect((await addToCart(token, 'p02', 6)).status).toBe(409);
    expect((await addToCart(token, 'p12', 1)).status).toBe(409);
  });

  it('risponde 404 per un prodotto inesistente', async () => {
    const token = await loginAs();
    expect((await addToCart(token, 'p99', 1)).status).toBe(404);
  });

  it('rimuove un prodotto, e risponde 404 se non è nel carrello', async () => {
    const token = await loginAs();
    await addToCart(token, 'p04', 1);
    const res = await request(app).delete('/cart/items/p04').set(auth(token)).expect(200);
    expect(res.body.items).toEqual([]);
    await request(app).delete('/cart/items/p04').set(auth(token)).expect(404);
  });

  it('tiene separati i carrelli degli utenti', async () => {
    const anna = await loginAs();
    const marco = await loginAs(MARCO);
    await addToCart(anna, 'p04', 1);
    const res = await request(app).get('/cart').set(auth(marco)).expect(200);
    expect(res.body.items).toEqual([]);
  });
});

describe('POST /cart/coupon', () => {
  it('applica uno sconto percentuale', async () => {
    const token = await loginAs();
    await addToCart(token, 'p01', 1);
    const res = await request(app)
      .post('/cart/coupon')
      .set(auth(token))
      .send({ code: 'benvenuto10' })
      .expect(200);
    expect(res.body).toMatchObject({
      couponCode: 'BENVENUTO10',
      subtotalCents: 6990,
      discountCents: 699,
      shippingCents: 0,
      totalCents: 6291,
    });
  });

  it('non sconta nulla sotto la soglia minima del coupon', async () => {
    const token = await loginAs();
    await addToCart(token, 'p07', 1);
    const res = await request(app)
      .post('/cart/coupon')
      .set(auth(token))
      .send({ code: 'MENO5' })
      .expect(200);
    expect(res.body.discountCents).toBe(0);
  });

  it('risponde 409 per un coupon scaduto', async () => {
    const token = await loginAs();
    const res = await request(app)
      .post('/cart/coupon')
      .set(auth(token))
      .send({ code: 'ESTATE2025' })
      .expect(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('risponde 404 per un coupon inesistente', async () => {
    const token = await loginAs();
    await request(app).post('/cart/coupon').set(auth(token)).send({ code: 'GRATIS' }).expect(404);
  });
});
