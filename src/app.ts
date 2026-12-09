import express, { type Express } from 'express';
import { authRouter } from './api/auth';
import { cartRouter } from './api/cart';
import { errorHandler, unknownRoute } from './api/errors';
import { ordersRouter } from './api/orders';
import { productsRouter } from './api/products';

export function createApp(): Express {
  const app = express();
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/auth', authRouter);
  app.use('/products', productsRouter);
  app.use('/cart', cartRouter);
  app.use('/orders', ordersRouter);

  app.use(unknownRoute);
  app.use(errorHandler);
  return app;
}
