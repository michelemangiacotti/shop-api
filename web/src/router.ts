import { CATEGORIES, type Category } from '../../src/core/types';

/** Le pagine del front-end. Il router usa l'hash per non scontrarsi con i percorsi dell'API. */
export type Route =
  | { name: 'catalogo'; category?: Category; page: number }
  | { name: 'prodotto'; id: string }
  | { name: 'carrello' }
  | { name: 'ordini' }
  | { name: 'ordine'; id: string }
  | { name: 'accedi'; returnTo?: string }
  | { name: 'sconosciuta' };

function isCategory(value: string | null): value is Category {
  return CATEGORIES.some((category) => category === value);
}

function pageNumber(value: string | null): number {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 ? page : 1;
}

export function parseRoute(hash: string): Route {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  const [path = '', query = ''] = raw.split('?');
  const params = new URLSearchParams(query);
  const segments = path.split('/').filter(Boolean).map(decodeURIComponent);

  if (segments.length === 0) {
    const category = params.get('categoria');
    const route: Route = { name: 'catalogo', page: pageNumber(params.get('pagina')) };
    return isCategory(category) ? { ...route, category } : route;
  }

  const [first, id] = segments;
  if (segments.length === 2 && first === 'prodotti' && id) return { name: 'prodotto', id };
  if (segments.length === 2 && first === 'ordini' && id) return { name: 'ordine', id };
  if (segments.length === 1) {
    if (first === 'carrello') return { name: 'carrello' };
    if (first === 'ordini') return { name: 'ordini' };
    if (first === 'accedi') {
      // Solo percorsi interni: niente redirect verso altri siti.
      const returnTo = params.get('torna');
      return returnTo?.startsWith('#/') ? { name: 'accedi', returnTo } : { name: 'accedi' };
    }
  }
  return { name: 'sconosciuta' };
}

export function hrefFor(route: Route): string {
  switch (route.name) {
    case 'catalogo': {
      const params = new URLSearchParams();
      if (route.category) params.set('categoria', route.category);
      if (route.page > 1) params.set('pagina', String(route.page));
      const query = params.toString();
      return query ? `#/?${query}` : '#/';
    }
    case 'prodotto':
      return `#/prodotti/${encodeURIComponent(route.id)}`;
    case 'carrello':
      return '#/carrello';
    case 'ordini':
      return '#/ordini';
    case 'ordine':
      return `#/ordini/${encodeURIComponent(route.id)}`;
    case 'accedi':
      return route.returnTo
        ? `#/accedi?${new URLSearchParams({ torna: route.returnTo }).toString()}`
        : '#/accedi';
    case 'sconosciuta':
      return '#/';
  }
}
