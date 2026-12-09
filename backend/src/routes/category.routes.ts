import { Router } from 'express';
import * as categoryController from '../controllers/category.controller';
import { requireAuth } from '../middlewares/auth.middleware';
import { validateRequest } from '../middlewares/validate.middleware';
import {
  categoryIdParamSchema,
  createCategorySchema,
  updateCategorySchema,
} from '../validators/category.validator';

const router = Router();

router.use(requireAuth);

router.get('/', categoryController.getCategories);

router.post(
  '/',
  validateRequest({ body: createCategorySchema }),
  categoryController.createCategory
);

router.patch(
  '/:id',
  validateRequest({ params: categoryIdParamSchema, body: updateCategorySchema }),
  categoryController.renameCategory
);

router.delete(
  '/:id',
  validateRequest({ params: categoryIdParamSchema }),
  categoryController.deleteCategory
);

export default router;
