import { Router } from 'express';
import {
  getTodos,
  createTodo,
  updateTodo,
  deleteTodo,
} from './todo.controller';
import { getTodoAi, askTodoAi } from './todoAi.controller';

const router = Router();

router.get('/:id/ai', getTodoAi);
router.post('/:id/ai', askTodoAi);

router.get('/', getTodos);
router.post('/', createTodo);
router.put('/', updateTodo);
router.delete('/', deleteTodo);

export default router;
