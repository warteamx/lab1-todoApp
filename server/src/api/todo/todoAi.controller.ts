import { Response } from 'express';
import { Request } from '@/common/types/express';
import { todoAiService } from '../../domain/todo/services/todoAi.service';
import { asyncHandler } from '../../common/utils/asyncHandler';

export const getTodoAi = asyncHandler(async(req: Request, res: Response) => {
  const userId = req.userClaims?.sub!;
  res.json(await todoAiService.getState(req.params.id, userId));
});

export const askTodoAi = asyncHandler(async(req: Request, res: Response) => {
  const userId = req.userClaims?.sub!;
  res.json(await todoAiService.ask(req.params.id, userId, req.body));
});
