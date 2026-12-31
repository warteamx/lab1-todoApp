import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockSql = vi.hoisted(() => vi.fn());

vi.mock('../../infrastructure/database/postgres', () => ({
  default: mockSql,
}));

import { getTodos } from '../../infrastructure/repositories/todo.repository';

describe('getTodos AI answers', () => {
  const todos = [{ id: '1' }, { id: '2' }];

  beforeEach(() => {
    mockSql.mockReset();
    mockSql.mockResolvedValueOnce(todos);
  });

  it('attaches the saved answer to its todo', async() => {
    mockSql.mockResolvedValueOnce([{ todo_id: '2', answer: 'Pack boxes' }]);

    await expect(getTodos('user-1')).resolves.toEqual([
      { id: '1', ai_answer: null },
      { id: '2', ai_answer: 'Pack boxes' },
    ]);
  });

  it('still returns the todos when AI notes cannot be read', async() => {
    mockSql.mockRejectedValueOnce(new Error('relation does not exist'));

    await expect(getTodos('user-1')).resolves.toEqual(todos);
  });
});
