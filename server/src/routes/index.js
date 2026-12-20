import { Router } from 'express';
import * as dashboardController from '../controllers/dashboardController.js';
import * as movementController from '../controllers/movementController.js';
import validate from '../middleware/validate.js';
import { listMovementsQuerySchema } from '../validators/movementSchemas.js';
import productRoutes from './productRoutes.js';

const router = Router();

router.use('/products', productRoutes);
router.get('/movements', validate({ query: listMovementsQuerySchema }), movementController.list);
router.get('/dashboard', dashboardController.summary);

export default router;
