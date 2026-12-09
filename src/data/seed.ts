import { hashPassword } from '../core/password';
import type { Coupon, Order, Product, User } from '../core/types';

// Calcolato una sola volta: scrypt è lento di proposito.
const DEMO_PASSWORD_HASH = hashPassword('password123');

export function seedProducts(): Product[] {
  return [
    { id: 'p01', name: 'Zaino da trekking 30 L', category: 'outdoor', priceCents: 6990, stock: 12 },
    { id: 'p02', name: 'Tenda due posti', category: 'outdoor', priceCents: 12900, stock: 5 },
    { id: 'p03', name: 'Sacco a pelo', category: 'outdoor', priceCents: 5990, stock: 8 },
    { id: 'p04', name: 'Lampada frontale', category: 'outdoor', priceCents: 1990, stock: 30 },
    { id: 'p05', name: 'Thermos 1 L', category: 'cucina', priceCents: 2490, stock: 20 },
    { id: 'p06', name: 'Borraccia termica', category: 'outdoor', priceCents: 1890, stock: 25 },
    { id: 'p07', name: 'Tazza smaltata', category: 'cucina', priceCents: 990, stock: 40 },
    {
      id: 'p08',
      name: 'Set di posate da campeggio',
      category: 'cucina',
      priceCents: 1290,
      stock: 15,
    },
    {
      id: 'p09',
      name: 'Giacca impermeabile',
      category: 'abbigliamento',
      priceCents: 8990,
      stock: 7,
    },
    {
      id: 'p10',
      name: 'Calze tecniche (2 paia)',
      category: 'abbigliamento',
      priceCents: 1490,
      stock: 50,
    },
    { id: 'p11', name: 'Cappello da sole', category: 'abbigliamento', priceCents: 1790, stock: 18 },
    { id: 'p12', name: 'Guanti in pile', category: 'abbigliamento', priceCents: 1590, stock: 0 },
  ];
}

export function seedUsers(): User[] {
  return [
    { id: 'u1', email: 'anna@example.com', name: 'Anna', passwordHash: DEMO_PASSWORD_HASH },
    { id: 'u2', email: 'marco@example.com', name: 'Marco', passwordHash: DEMO_PASSWORD_HASH },
  ];
}

export function seedCoupons(): Coupon[] {
  return [
    { code: 'BENVENUTO10', type: 'percent', value: 10 },
    { code: 'MENO5', type: 'fixed', value: 500, minSubtotalCents: 3000 },
    { code: 'ESTATE2025', type: 'percent', value: 20, expiresAt: '2025-09-30' },
  ];
}

export function seedOrders(): Order[] {
  return [
    {
      id: 'ord_1001',
      userId: 'u1',
      items: [{ productId: 'p04', name: 'Lampada frontale', unitPriceCents: 1990, quantity: 2 }],
      subtotalCents: 3980,
      discountCents: 0,
      shippingCents: 490,
      totalCents: 4470,
      status: 'shipped',
      createdAt: '2026-10-02T09:15:00.000Z',
      paidAt: '2026-10-02T09:16:30.000Z',
    },
    {
      id: 'ord_1002',
      userId: 'u2',
      items: [{ productId: 'p09', name: 'Giacca impermeabile', unitPriceCents: 8990, quantity: 1 }],
      subtotalCents: 8990,
      discountCents: 899,
      shippingCents: 0,
      totalCents: 8091,
      couponCode: 'BENVENUTO10',
      status: 'paid',
      createdAt: '2026-11-20T17:40:00.000Z',
      paidAt: '2026-11-20T17:41:10.000Z',
    },
  ];
}
