import type { Coupon } from '../core/types';

/** Sconto in centesimi su un subtotale. Restituisce 0 se il coupon non si applica. */
export function applyDiscount(subtotalCents: number, coupon?: Coupon): number {
  if (!coupon) return 0;
  if (subtotalCents < (coupon.minSubtotalCents ?? 0)) return 0;
  const discountCents =
    coupon.type === 'percent' ? Math.round((subtotalCents * coupon.value) / 100) : coupon.value;
  return Math.min(discountCents, subtotalCents);
}

/** Un coupon vale fino all'ultimo giorno indicato in expiresAt, incluso. */
export function isCouponExpired(coupon: Coupon, today = new Date().toISOString().slice(0, 10)) {
  return coupon.expiresAt !== undefined && today > coupon.expiresAt;
}
