import type { Cart, Coupon, Order, Product, SentMail, Session, User } from '../core/types';
import { seedCoupons, seedOrders, seedProducts, seedUsers } from './seed';

/** Dati in memoria al posto di un database: a ogni avvio ripartono dal seed. */
export interface Store {
  products: Product[];
  users: User[];
  coupons: Coupon[];
  orders: Order[];
  carts: Map<string, Cart>;
  sessions: Map<string, Session>;
  outbox: SentMail[];
  nextOrderNumber: number;
}

export const store: Store = createStore();

/** Riporta i dati allo stato iniziale. I test lo eseguono prima di ogni caso (test/setup.ts). */
export function resetStore(): void {
  Object.assign(store, createStore());
}

function createStore(): Store {
  return {
    products: seedProducts(),
    users: seedUsers(),
    coupons: seedCoupons(),
    orders: seedOrders(),
    carts: new Map(),
    sessions: new Map(),
    outbox: [],
    nextOrderNumber: 1003,
  };
}
