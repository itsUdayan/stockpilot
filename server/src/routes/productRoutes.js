import { Router } from 'express';
import * as productController from '../controllers/productController.js';
import validate from '../middleware/validate.js';
import { createMovementSchema, listMovementsQuerySchema } from '../validators/movementSchemas.js';
import {
  createProductSchema,
  idParamSchema,
  listProductsQuerySchema,
  updateProductSchema,
} from '../validators/productSchemas.js';

const router = Router();

router.get('/', validate({ query: listProductsQuerySchema }), productController.list);
router.get('/categories', productController.categories);
router.post('/', validate({ body: createProductSchema }), productController.create);
router.get('/:id', validate({ params: idParamSchema }), productController.getOne);
router.patch('/:id', validate({ params: idParamSchema, body: updateProductSchema }), productController.update);
router.delete('/:id', validate({ params: idParamSchema }), productController.remove);

router.get(
  '/:id/movements',
  validate({ params: idParamSchema, query: listMovementsQuerySchema.omit({ product: true }) }),
  productController.listMovements,
);
router.post('/:id/movements', validate({ params: idParamSchema, body: createMovementSchema }), productController.addMovement);

export default router;
