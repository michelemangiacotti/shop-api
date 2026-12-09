export const CATEGORIES = ['outdoor', 'cucina', 'abbigliamento'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface Product {
  id: string;
  name: string;
  category: Category;
  priceCents: number;
  stock: number;
}

export interface User {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
}

export interface Session {
  token: string;
  userId: string;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface Cart {
  items: CartItem[];
  couponCode?: string;
}

export interface Coupon {
  code: string;
  type: 'percent' | 'fixed';
  /** Percentuale (1-100) per i coupon 'percent', centesimi per i coupon 'fixed'. */
  value: number;
  minSubtotalCents?: number;
  /** Ultimo giorno di validità, in formato YYYY-MM-DD. */
  expiresAt?: string;
}

export type OrderStatus = 'pending' | 'paid' | 'shipped';

export interface OrderItem {
  productId: string;
  name: string;
  unitPriceCents: number;
  quantity: number;
}

export interface Order {
  id: string;
  userId: string;
  items: OrderItem[];
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  totalCents: number;
  couponCode?: string;
  status: OrderStatus;
  createdAt: string;
  paidAt?: string;
}

export interface SentMail {
  to: string;
  subject: string;
  text: string;
  sentAt: string;
}
