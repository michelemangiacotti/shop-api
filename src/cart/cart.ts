import { getProduct } from '../core/catalog';
import { conflict, notFound } from '../core/errors';
import type { Cart, Coupon } from '../core/types';
import { store } from '../data/store';
import { applyDiscount, isCouponExpired } from './discount';

export const FREE_SHIPPING_FROM_CENTS = 5000;
export const SHIPPING_CENTS = 490;

export interface CartLine {
  productId: string;
  name: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
}

export interface CartTotals {
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  totalCents: number;
}

export interface CartSummary extends CartTotals {
  items: CartLine[];
  couponCode?: string;
}

function cartOf(userId: string): Cart {
  let cart = store.carts.get(userId);
  if (!cart) {
    cart = { items: [] };
    store.carts.set(userId, cart);
  }
  return cart;
}

export function summarizeCart(userId: string): CartSummary {
  const cart = cartOf(userId);
  const items = cart.items.map((item): CartLine => {
    const product = getProduct(item.productId);
    return {
      productId: product.id,
      name: product.name,
      unitPriceCents: product.priceCents,
      quantity: item.quantity,
      lineTotalCents: product.priceCents * item.quantity,
    };
  });
  const coupon = store.coupons.find((candidate) => candidate.code === cart.couponCode);
  return { items, couponCode: cart.couponCode, ...computeTotals(items, coupon) };
}

export function computeTotals(lines: CartLine[], coupon?: Coupon): CartTotals {
  const subtotalCents = lines.reduce((sum, line) => sum + line.lineTotalCents, 0);
  const discountCents = applyDiscount(subtotalCents, coupon);
  const discountedCents = subtotalCents - discountCents;
  const shippingCents =
    subtotalCents === 0 || discountedCents >= FREE_SHIPPING_FROM_CENTS ? 0 : SHIPPING_CENTS;
  return {
    subtotalCents,
    discountCents,
    shippingCents,
    totalCents: discountedCents + shippingCents,
  };
}

export function addItem(userId: string, productId: string, quantity: number): CartSummary {
  const product = getProduct(productId);
  const cart = cartOf(userId);
  const existing = cart.items.find((item) => item.productId === productId);
  const wanted = (existing?.quantity ?? 0) + quantity;
  if (wanted > product.stock) {
    throw conflict(`Disponibilità insufficiente per ${product.name}: ne restano ${product.stock}`);
  }
  if (existing) existing.quantity = wanted;
  else cart.items.push({ productId, quantity });
  return summarizeCart(userId);
}

export function removeItem(userId: string, productId: string): CartSummary {
  const cart = cartOf(userId);
  const index = cart.items.findIndex((item) => item.productId === productId);
  if (index === -1) throw notFound(`Il prodotto ${productId} non è nel carrello`);
  cart.items.splice(index, 1);
  return summarizeCart(userId);
}

export function applyCoupon(userId: string, code: string): CartSummary {
  const coupon = store.coupons.find((candidate) => candidate.code === code.toUpperCase());
  if (!coupon) throw notFound(`Il coupon ${code} non esiste`);
  if (isCouponExpired(coupon)) throw conflict(`Il coupon ${coupon.code} è scaduto`);
  cartOf(userId).couponCode = coupon.code;
  return summarizeCart(userId);
}

export function clearCart(userId: string): void {
  store.carts.delete(userId);
}
