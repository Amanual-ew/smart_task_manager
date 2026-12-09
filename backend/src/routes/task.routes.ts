import { Router } from 'express';
import * as taskController from '../controllers/task.controller';
import { requireAuth } from '../middlewares/auth.middleware';
import { validateRequest } from '../middlewares/validate.middleware';
import {
  createSubtaskSchema,
  createTaskSchema,
  subtaskIdParamSchema,
  taskIdParamSchema,
  taskQuerySchema,
  updateSubtaskSchema,
  updateTaskSchema,
} from '../validators/task.validator';

const router = Router();

router.use(requireAuth);

router.get('/', validateRequest({ query: taskQuerySchema }), taskController.getTasks);

router.post('/', validateRequest({ body: createTaskSchema }), taskController.createTask);

router.get('/:id', validateRequest({ params: taskIdParamSchema }), taskController.getTask);

router.patch(
  '/:id',
  validateRequest({ params: taskIdParamSchema, body: updateTaskSchema }),
  taskController.updateTask
);

router.patch(
  '/:id/complete',
  validateRequest({ params: taskIdParamSchema }),
  taskController.completeTask
);

router.delete('/:id', validateRequest({ params: taskIdParamSchema }), taskController.deleteTask);

// Subtask endpoints
router.post(
  '/:id/subtasks',
  validateRequest({ params: taskIdParamSchema, body: createSubtaskSchema }),
  taskController.addSubtask
);

router.patch(
  '/:id/subtasks/:subtaskId',
  validateRequest({ params: subtaskIdParamSchema, body: updateSubtaskSchema }),
  taskController.updateSubtask
);

router.delete(
  '/:id/subtasks/:subtaskId',
  validateRequest({ params: subtaskIdParamSchema }),
  taskController.deleteSubtask
);

export default router;
