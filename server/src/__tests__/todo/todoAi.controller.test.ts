import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import express, { Response, NextFunction } from 'express';
import { getTodoAi, askTodoAi } from '../../api/todo/todoAi.controller';
import type { TodoAiState } from '../../domain/todo/entities/todoAi.entity';

vi.mock('../../domain/todo/services/todoAi.service', () => ({
  todoAiService: {
    getState: vi.fn(),
    ask: vi.fn(),
  },
}));

import { todoAiService } from '../../domain/todo/services/todoAi.service';

const createTestApp = () => {
  const app = express();
  app.use(express.json());
  app.use((req: any, _res: Response, next: NextFunction) => {
    req.userClaims = { sub: 'user-1' };
    next();
  });
  app.get('/:id/ai', getTodoAi);
  app.post('/:id/ai', askTodoAi);
  return app;
};

const mockState: TodoAiState = {
  note: {
    preset: 'steps',
    prompt: null,
    answer: '1. Pack',
    updated_at: '2026-01-01T00:00:00Z',
  },
  remaining: 7,
  limit: 10,
};

describe('todoAi controller', () => {
  const app = createTestApp();

  beforeEach(() => vi.clearAllMocks());

  describe('GET /:id/ai', () => {
    it('returns state from todoAiService.getState', async() => {
      vi.mocked(todoAiService.getState).mockResolvedValue(mockState);

      const res = await request(app).get('/5/ai');

      expect(res.status).toBe(200);
      expect(res.body).toEqual(mockState);
      expect(todoAiService.getState).toHaveBeenCalledWith('5', 'user-1');
    });

    it('passes the correct id from route params', async() => {
      vi.mocked(todoAiService.getState).mockResolvedValue({
        ...mockState,
        remaining: 3,
      });

      await request(app).get('/42/ai');

      expect(todoAiService.getState).toHaveBeenCalledWith('42', 'user-1');
    });
  });

  describe('POST /:id/ai', () => {
    it('returns state from todoAiService.ask with the request body', async() => {
      vi.mocked(todoAiService.ask).mockResolvedValue(mockState);

      const res = await request(app).post('/5/ai').send({ preset: 'steps' });

      expect(res.status).toBe(200);
      expect(res.body).toEqual(mockState);
      expect(todoAiService.ask).toHaveBeenCalledWith('5', 'user-1', {
        preset: 'steps',
      });
    });

    it('forwards prompt body to the service', async() => {
      vi.mocked(todoAiService.ask).mockResolvedValue(mockState);

      await request(app).post('/7/ai').send({ prompt: 'help me' });

      expect(todoAiService.ask).toHaveBeenCalledWith('7', 'user-1', {
        prompt: 'help me',
      });
    });
  });
});
