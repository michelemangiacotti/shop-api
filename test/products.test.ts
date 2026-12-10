import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app, ids } from './helpers';

describe('GET /products', () => {
  it('restituisce la prima pagina del catalogo', async () => {
    const res = await request(app).get('/products?limit=5').expect(200);
    expect(ids(res.body.items)).toEqual(['p01', 'p02', 'p03', 'p04', 'p05']);
    expect(res.body).toMatchObject({ page: 1, limit: 5, hasNext: true });
  });

  it('la seconda pagina riprende dal prodotto dopo l’ultimo della prima', async () => {
    const res = await request(app).get('/products?limit=5&page=2').expect(200);
    expect(ids(res.body.items)).toEqual(['p06', 'p07', 'p08', 'p09', 'p10']);
    expect(res.body).toMatchObject({ page: 2, limit: 5, hasNext: true });
  });

  it('scorrendo tutte le pagine ogni prodotto compare una sola volta', async () => {
    const seen: string[] = [];
    for (let page = 1; ; page++) {
      const res = await request(app).get(`/products?limit=5&page=${page}`).expect(200);
      seen.push(...ids(res.body.items));
      if (!res.body.hasNext) break;
    }
    expect(seen).toEqual([
      'p01',
      'p02',
      'p03',
      'p04',
      'p05',
      'p06',
      'p07',
      'p08',
      'p09',
      'p10',
      'p11',
      'p12',
    ]);
  });

  it("l'ultima pagina piena non annuncia una pagina successiva", async () => {
    const res = await request(app).get('/products?limit=6&page=2').expect(200);
    expect(ids(res.body.items)).toEqual(['p07', 'p08', 'p09', 'p10', 'p11', 'p12']);
    expect(res.body.hasNext).toBe(false);
  });

  it('filtra per categoria', async () => {
    const res = await request(app).get('/products?category=abbigliamento').expect(200);
    expect(ids(res.body.items)).toEqual(['p09', 'p10', 'p11', 'p12']);
    expect(res.body.hasNext).toBe(false);
  });

  it('rifiuta un limit fuori intervallo', async () => {
    const res = await request(app).get('/products?limit=0').expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rifiuta una categoria sconosciuta', async () => {
    const res = await request(app).get('/products?category=giardino').expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('GET /products/:id', () => {
  it('restituisce il prodotto', async () => {
    const res = await request(app).get('/products/p04').expect(200);
    expect(res.body).toMatchObject({ id: 'p04', name: 'Lampada frontale', priceCents: 1990 });
  });

  it('risponde 404 se il prodotto non esiste', async () => {
    const res = await request(app).get('/products/p99').expect(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
