import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../infrastructure/repositories/todoAi.repository', () => ({
  findTaskText: vi.fn(),
  findNote: vi.fn(),
  saveNote: vi.fn(),
  countUsageToday: vi.fn(),
  reserveUsage: vi.fn(),
  releaseUsage: vi.fn(),
}));
vi.mock('../../infrastructure/ai/bedrock.client', () => ({
  generateText: vi.fn(),
}));

import * as repository from '../../infrastructure/repositories/todoAi.repository';
import { generateText } from '../../infrastructure/ai/bedrock.client';
import { todoAiService } from '../../domain/todo/services/todoAi.service';

describe('todoAiService', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(repository.findTaskText).mockResolvedValue('Plan the move');
    vi.mocked(repository.reserveUsage).mockResolvedValue({
      count: 3,
      usage_date: '2026-01-15',
    });
    vi.mocked(generateText).mockResolvedValue('1. Pack');
  });

  it('returns the saved note and clamps exhausted quota to zero', async() => {
    const note = {
      preset: 'tips' as const,
      prompt: 'avoid delays',
      answer: 'Start early',
      updated_at: '2026-01-15T10:00:00Z',
    };
    vi.mocked(repository.findNote).mockResolvedValue(note);
    vi.mocked(repository.countUsageToday).mockResolvedValue(12);

    await expect(todoAiService.getState('5', 'user-1')).resolves.toEqual({
      note,
      remaining: 0,
      limit: 10,
    });
    expect(repository.findTaskText).toHaveBeenCalledWith('5', 'user-1');
    expect(repository.findNote).toHaveBeenCalledWith('5', 'user-1');
    expect(repository.countUsageToday).toHaveBeenCalledWith('user-1');
  });

  it('saves the answer and returns the remaining quota', async() => {
    vi.mocked(repository.saveNote).mockResolvedValue({
      preset: 'steps',
      prompt: null,
      answer: '1. Pack',
      updated_at: '2026-01-15T10:00:00Z',
    });

    const state = await todoAiService.ask('5', 'user-1', {
      preset: 'steps',
      prompt: '   ',
    });

    expect(state.remaining).toBe(7);
    expect(repository.saveNote).toHaveBeenCalledWith(
      '5',
      'user-1',
      expect.objectContaining({
        preset: 'steps',
        prompt: null,
        answer: '1. Pack',
      })
    );
    expect(vi.mocked(generateText).mock.calls[0][1]).toContain('Plan the move');
  });

  it.each([
    ['abc', { preset: 'steps' }],
    ['5', {}],
    ['5', undefined],
    ['5', { preset: 'other' }],
    ['5', { prompt: 'x'.repeat(301) }],
    ['5', { prompt: 42 }],
  ])('rejects invalid input (%s, %j) without using quota', async(id, body) => {
    await expect(todoAiService.ask(id, 'user-1', body)).rejects.toMatchObject({
      statusCode: 400,
    });
    expect(repository.reserveUsage).not.toHaveBeenCalled();
  });

  it('does not expose or spend quota on another user\'s todo', async() => {
    vi.mocked(repository.findTaskText).mockResolvedValue(null);

    await expect(
      todoAiService.ask('5', 'user-2', { preset: 'tips' })
    ).rejects.toMatchObject({ statusCode: 404 });
    await expect(todoAiService.getState('5', 'user-2')).rejects.toMatchObject({
      statusCode: 404,
    });
    expect(repository.reserveUsage).not.toHaveBeenCalled();
    expect(repository.findNote).not.toHaveBeenCalled();
  });

  it('does not call the model once the daily limit is reached', async() => {
    vi.mocked(repository.reserveUsage).mockResolvedValue(null);

    await expect(
      todoAiService.ask('5', 'user-1', { preset: 'steps' })
    ).rejects.toMatchObject({ statusCode: 429 });
    expect(generateText).not.toHaveBeenCalled();
  });

  it('gives the request back when the model call fails', async() => {
    vi.mocked(generateText).mockRejectedValue(new Error('timeout'));

    await expect(
      todoAiService.ask('5', 'user-1', { prompt: 'help' })
    ).rejects.toMatchObject({ statusCode: 502 });
    expect(repository.releaseUsage).toHaveBeenCalledWith(
      'user-1',
      '2026-01-15',
      3
    );
    expect(repository.saveNote).not.toHaveBeenCalled();
  });

  it('releases the quota when saveNote fails after a successful Bedrock call', async() => {
    vi.mocked(repository.saveNote).mockRejectedValue(new Error('db error'));

    await expect(
      todoAiService.ask('5', 'user-1', { preset: 'steps' })
    ).rejects.toThrow('db error');
    expect(repository.releaseUsage).toHaveBeenCalledWith(
      'user-1',
      '2026-01-15',
      3
    );
  });
});
