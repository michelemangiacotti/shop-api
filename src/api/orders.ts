import { Router } from 'express';
import { createOrder, getOrderForUser, listOrders, payOrder } from '../core/orders';
import { currentUserId, requireAuth } from './auth';

export const ordersRouter = Router();

ordersRouter.use(requireAuth);

ordersRouter.get('/', (_req, res) => {
  res.json(listOrders(currentUserId(res)));
});

ordersRouter.post('/', (_req, res) => {
  res.status(201).json(createOrder(currentUserId(res)));
});

ordersRouter.get('/:id', (req, res) => {
  res.json(getOrderForUser(currentUserId(res), req.params.id));
});

ordersRouter.post('/:id/pay', (req, res) => {
  res.json(payOrder(currentUserId(res), req.params.id));
});
