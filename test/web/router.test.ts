import { describe, expect, it } from 'vitest';
import { hrefFor, parseRoute } from '../../web/src/router';

describe('parseRoute', () => {
  it('apre il catalogo con hash vuoto o radice', () => {
    expect(parseRoute('')).toEqual({ name: 'catalogo', page: 1 });
    expect(parseRoute('#/')).toEqual({ name: 'catalogo', page: 1 });
  });

  it('legge categoria e pagina del catalogo', () => {
    expect(parseRoute('#/?categoria=cucina&pagina=2')).toEqual({
      name: 'catalogo',
      category: 'cucina',
      page: 2,
    });
  });

  it('ignora categorie e pagine non valide', () => {
    expect(parseRoute('#/?categoria=giardino&pagina=zero')).toEqual({ name: 'catalogo', page: 1 });
    expect(parseRoute('#/?pagina=-3')).toEqual({ name: 'catalogo', page: 1 });
  });

  it('riconosce scheda prodotto e dettaglio ordine', () => {
    expect(parseRoute('#/prodotti/p01')).toEqual({ name: 'prodotto', id: 'p01' });
    expect(parseRoute('#/ordini/ord_1001')).toEqual({ name: 'ordine', id: 'ord_1001' });
  });

  it('riconosce carrello, ordini e accesso con la pagina di ritorno', () => {
    expect(parseRoute('#/carrello')).toEqual({ name: 'carrello' });
    expect(parseRoute('#/ordini')).toEqual({ name: 'ordini' });
    expect(parseRoute('#/accedi')).toEqual({ name: 'accedi' });
    expect(parseRoute('#/accedi?torna=%23%2Fcarrello')).toEqual({
      name: 'accedi',
      returnTo: '#/carrello',
    });
  });

  it('accetta come pagina di ritorno solo percorsi interni', () => {
    expect(parseRoute('#/accedi?torna=https%3A%2F%2Fesempio.it')).toEqual({ name: 'accedi' });
  });

  it('segnala le pagine sconosciute', () => {
    expect(parseRoute('#/boh')).toEqual({ name: 'sconosciuta' });
  });
});

describe('hrefFor', () => {
  it('costruisce gli indirizzi che parseRoute rilegge', () => {
    const routes = [
      { name: 'catalogo', page: 1 },
      { name: 'catalogo', category: 'outdoor', page: 3 },
      { name: 'prodotto', id: 'p12' },
      { name: 'carrello' },
      { name: 'ordini' },
      { name: 'ordine', id: 'ord_1002' },
      { name: 'accedi', returnTo: '#/ordini' },
    ] as const;
    for (const route of routes) {
      expect(parseRoute(hrefFor(route))).toEqual(route);
    }
  });

  it('lascia la radice pulita per la prima pagina del catalogo', () => {
    expect(hrefFor({ name: 'catalogo', page: 1 })).toBe('#/');
  });
});
