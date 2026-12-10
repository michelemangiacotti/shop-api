import type { CartSummary } from '../../src/cart/cart';
import type { ProductPage } from '../../src/core/catalog';
import type { Category, Order, Product } from '../../src/core/types';
import { clearSession, getSession } from './session';

/** Errore di una chiamata all'API, con il messaggio in italiano da mostrare all'utente. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface ErrorBody {
  error: { code: string; message: string; details?: { path: string; message: string }[] };
}

function isErrorBody(body: unknown): body is ErrorBody {
  if (typeof body !== 'object' || body === null || !('error' in body)) return false;
  const { error } = body;
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    'message' in error &&
    typeof error.code === 'string' &&
    typeof error.message === 'string'
  );
}

/** Converte una risposta d'errore `{ error: { code, message, details? } }` in ApiError. */
export function toApiError(status: number, body: unknown): ApiError {
  if (!isErrorBody(body)) {
    return new ApiError(
      status,
      `HTTP_${status}`,
      `Il negozio non risponde (errore ${status}). Riprova tra poco.`,
    );
  }
  const { code, message, details } = body.error;
  const extra = details?.map((detail) => detail.message).join(', ');
  return new ApiError(status, code, extra ? `${message}: ${extra}` : message);
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'DELETE';
  body?: unknown;
  token?: string;
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  const init: RequestInit = { method: options.method ?? 'GET', headers };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(options.body);
  }

  let response: Response;
  try {
    response = await fetch(path, init);
  } catch {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Impossibile raggiungere il negozio. Controlla la connessione e riprova.',
    );
  }

  if (response.status === 204) return undefined as T;
  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) throw toApiError(response.status, body);
  return body as T;
}

/**
 * La sessione manca o l'API non la riconosce più: si torna all'accesso.
 * Un 401 del login (credenziali sbagliate) invece non è un errore di sessione.
 */
export function isSessionError(error: unknown): error is ApiError {
  return (
    error instanceof ApiError &&
    (error.code === 'SESSIONE_ASSENTE' || error.code === 'SESSIONE_SCADUTA')
  );
}

/** Chiamata a una rotta protetta: se l'API rifiuta il token la sessione si chiude. */
async function authed<T>(path: string, options: Omit<RequestOptions, 'token'> = {}): Promise<T> {
  const session = getSession();
  if (!session) throw new ApiError(401, 'SESSIONE_ASSENTE', 'Accedi per continuare.');
  try {
    return await request<T>(path, { ...options, token: session.token });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      clearSession();
      throw new ApiError(
        401,
        'SESSIONE_SCADUTA',
        'La sessione è scaduta: accedi di nuovo per continuare.',
      );
    }
    throw error;
  }
}

/** 12 prodotti per pagina: righe piene con 2, 3 o 4 colonne. */
export const PAGE_SIZE = 12;

export function listProducts(page: number, category?: Category): Promise<ProductPage> {
  const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
  if (category) params.set('category', category);
  return request(`/products?${params.toString()}`);
}

export function getProduct(id: string): Promise<Product> {
  return request(`/products/${encodeURIComponent(id)}`);
}

export function login(email: string, password: string): Promise<{ token: string }> {
  return request('/auth/login', { method: 'POST', body: { email, password } });
}

export function logout(): Promise<void> {
  return authed('/auth/logout', { method: 'POST' });
}

export function getCart(): Promise<CartSummary> {
  return authed('/cart');
}

export function addToCart(productId: string, quantity: number): Promise<CartSummary> {
  return authed('/cart/items', { method: 'POST', body: { productId, quantity } });
}

export function removeFromCart(productId: string): Promise<CartSummary> {
  return authed(`/cart/items/${encodeURIComponent(productId)}`, { method: 'DELETE' });
}

export function applyCoupon(code: string): Promise<CartSummary> {
  return authed('/cart/coupon', { method: 'POST', body: { code } });
}

export function listOrders(): Promise<Order[]> {
  return authed('/orders');
}

export function createOrder(): Promise<Order> {
  return authed('/orders', { method: 'POST' });
}

export function getOrder(id: string): Promise<Order> {
  return authed(`/orders/${encodeURIComponent(id)}`);
}

export function payOrder(id: string): Promise<Order> {
  return authed(`/orders/${encodeURIComponent(id)}/pay`, { method: 'POST' });
}
