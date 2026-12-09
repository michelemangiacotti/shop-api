import { describe, expect, it } from 'vitest';
import { applyDiscount, isCouponExpired } from '../src/cart/discount';
import type { Coupon } from '../src/core/types';

const tenPercent: Coupon = { code: 'DIECI', type: 'percent', value: 10 };
const fiveEuro: Coupon = { code: 'MENO5', type: 'fixed', value: 500, minSubtotalCents: 3000 };

describe('applyDiscount', () => {
  it('senza coupon non sconta nulla', () => {
    expect(applyDiscount(5000)).toBe(0);
  });

  it('calcola la percentuale sui centesimi', () => {
    expect(applyDiscount(6990, tenPercent)).toBe(699);
  });

  it('arrotonda al centesimo più vicino', () => {
    expect(applyDiscount(1995, tenPercent)).toBe(200);
  });

  it('applica lo sconto fisso dalla soglia in su', () => {
    expect(applyDiscount(3000, fiveEuro)).toBe(500);
  });

  it('ignora lo sconto fisso sotto la soglia', () => {
    expect(applyDiscount(2999, fiveEuro)).toBe(0);
  });

  it('non supera mai il subtotale', () => {
    expect(applyDiscount(800, { code: 'MENO10', type: 'fixed', value: 1000 })).toBe(800);
  });
});

describe('isCouponExpired', () => {
  const summer: Coupon = { code: 'ESTATE', type: 'percent', value: 20, expiresAt: '2025-09-30' };

  it("vale fino all'ultimo giorno incluso", () => {
    expect(isCouponExpired(summer, '2025-09-30')).toBe(false);
  });

  it('scade il giorno dopo', () => {
    expect(isCouponExpired(summer, '2025-10-01')).toBe(true);
  });

  it('senza data di scadenza non scade', () => {
    expect(isCouponExpired(tenPercent, '2099-01-01')).toBe(false);
  });
});
