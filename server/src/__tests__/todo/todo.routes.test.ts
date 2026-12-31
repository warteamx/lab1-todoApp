import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express, { Response, NextFunction } from 'express';

vi.mock('../../domain/todo/services/todoAi.service', () => ({
  todoAiService: { getState: vi.fn(), ask: vi.fn() },
}));

vi.mock('../../domain/todo/services/todo.service', () => ({
  todoService: {
    getTodos: vi.fn(),
    createTodo: vi.fn(),
    updateTodo: vi.fn(),
    deleteTodo: vi.fn(),
  },
}));

import todoRouter from '../../api/todo/todo.routes';
import { todoAiService } from '../../domain/todo/services/todoAi.service';

const createTestApp = () => {
  const app = express();
  app.use(express.json());
  app.use((req: any, _res: Response, next: NextFunction) => {
    req.userClaims = { sub: 'user-1' };
    next();
  });
  app.use('/api/todo', todoRouter);
  return app;
};

const mockState = { note: null, remaining: 10, limit: 10 };

describe('todo.routes — AI endpoints', () => {
  const app = createTestApp();

  beforeEach(() => vi.clearAllMocks());

  it('GET /api/todo/:id/ai calls getState and returns AI state', async() => {
    vi.mocked(todoAiService.getState).mockResolvedValue(mockState);

    const res = await request(app).get('/api/todo/5/ai');

    expect(res.status).toBe(200);
    expect(res.body).toEqual(mockState);
    expect(todoAiService.getState).toHaveBeenCalledWith('5', 'user-1');
  });

  it('POST /api/todo/:id/ai calls ask with body and returns AI state', async() => {
    vi.mocked(todoAiService.ask).mockResolvedValue(mockState);

    const res = await request(app)
      .post('/api/todo/5/ai')
      .send({ preset: 'tips' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual(mockState);
    expect(todoAiService.ask).toHaveBeenCalledWith('5', 'user-1', {
      preset: 'tips',
    });
  });
});
