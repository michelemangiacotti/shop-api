import { Router } from 'express';
import { getProduct, listProducts } from '../core/catalog';
import { listProductsQuerySchema } from '../schemas/product';

export const productsRouter = Router();

productsRouter.get('/', (req, res) => {
  const query = listProductsQuerySchema.parse(req.query);
  res.json(listProducts(query));
});

productsRouter.get('/:id', (req, res) => {
  res.json(getProduct(req.params.id));
});
