import { store } from '../data/store';
import { conflict, notFound } from './errors';
import type { Category, Product } from './types';

export interface ListProductsQuery {
  page: number;
  limit: number;
  category?: Category;
}

export interface ProductPage {
  items: Product[];
  page: number;
  limit: number;
  hasNext: boolean;
}

/** Simula una query SQL: WHERE category = ? ORDER BY id LIMIT ? OFFSET ? */
function queryProducts(filter: { category?: Category; offset: number; limit: number }): Product[] {
  const rows = filter.category
    ? store.products.filter((product) => product.category === filter.category)
    : store.products;
  return rows.slice(filter.offset, filter.offset + filter.limit);
}

export function listProducts({ page, limit, category }: ListProductsQuery): ProductPage {
  // Le pagine sono lunghe `limit`: la riga in più letta serve solo a sapere se esiste una
  // pagina successiva e non deve spostare l'offset, altrimenti ogni pagina ne salta una.
  const offset = (page - 1) * limit;
  const rows = queryProducts({ category, offset, limit: limit + 1 });
  return {
    items: rows.slice(0, limit),
    page,
    limit,
    hasNext: rows.length > limit,
  };
}

export function getProduct(id: string): Product {
  const product = store.products.find((candidate) => candidate.id === id);
  if (!product) throw notFound(`Prodotto ${id} non trovato`);
  return product;
}

/** Variazione di magazzino: delta negativo per i prelievi, positivo per i rientri. */
export function adjustStock(productId: string, delta: number): Product {
  const product = getProduct(productId);
  const stock = product.stock + delta;
  if (stock < 0) throw conflict(`Disponibilità insufficiente per ${product.name}`);
  product.stock = stock;
  return product;
}
