import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { ANNA, app, auth, loginAs } from './helpers';

describe('POST /auth/login', () => {
  it('restituisce un token con le credenziali corrette', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: ANNA, password: 'password123' })
      .expect(201);
    expect(res.body.token).toEqual(expect.any(String));
  });

  it("accetta l'email con le maiuscole", async () => {
    await request(app)
      .post('/auth/login')
      .send({ email: 'Anna@Example.com', password: 'password123' })
      .expect(201);
  });

  it('risponde 401 con la password sbagliata', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: ANNA, password: 'sbagliata' })
      .expect(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it("risponde 400 se manca l'email", async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ password: 'password123' })
      .expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('rotte protette', () => {
  it('rispondono 401 senza token', async () => {
    await request(app).get('/cart').expect(401);
  });

  it('rispondono 401 dopo il logout', async () => {
    const token = await loginAs();
    await request(app).post('/auth/logout').set(auth(token)).expect(204);
    await request(app).get('/cart').set(auth(token)).expect(401);
  });
});
