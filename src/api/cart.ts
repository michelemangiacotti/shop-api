import { Router } from 'express';
import { addItem, applyCoupon, removeItem, summarizeCart } from '../cart/cart';
import { addItemSchema, applyCouponSchema } from '../schemas/cart';
import { currentUserId, requireAuth } from './auth';

export const cartRouter = Router();

cartRouter.use(requireAuth);

cartRouter.get('/', (_req, res) => {
  res.json(summarizeCart(currentUserId(res)));
});

cartRouter.post('/items', (req, res) => {
  const { productId, quantity } = addItemSchema.parse(req.body);
  res.json(addItem(currentUserId(res), productId, quantity));
});

cartRouter.delete('/items/:productId', (req, res) => {
  res.json(removeItem(currentUserId(res), req.params.productId));
});

cartRouter.post('/coupon', (req, res) => {
  const { code } = applyCouponSchema.parse(req.body);
  res.json(applyCoupon(currentUserId(res), code));
});
