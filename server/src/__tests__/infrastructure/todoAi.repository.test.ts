import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockSql = vi.hoisted(() => {
  const fn = vi.fn() as any;
  return fn;
});

vi.mock('../../infrastructure/database/postgres', () => ({
  default: mockSql,
}));

import {
  findTaskText,
  findNote,
  saveNote,
  countUsageToday,
  reserveUsage,
  releaseUsage,
} from '../../infrastructure/repositories/todoAi.repository';

describe('todoAi.repository', () => {
  beforeEach(() => vi.clearAllMocks());

  describe('findTaskText', () => {
    it('returns the task string when the row exists', async() => {
      mockSql.mockResolvedValue([{ task: 'Plan the move' }]);
      expect(await findTaskText('1', 'user-1')).toBe('Plan the move');
    });

    it('returns empty string when task is null', async() => {
      mockSql.mockResolvedValue([{ task: null }]);
      expect(await findTaskText('1', 'user-1')).toBe('');
    });

    it('returns null when no row is found', async() => {
      mockSql.mockResolvedValue([]);
      expect(await findTaskText('1', 'user-1')).toBeNull();
    });

    it('wraps sql errors in DatabaseException', async() => {
      mockSql.mockRejectedValue(new Error('connection lost'));
      await expect(findTaskText('1', 'user-1')).rejects.toMatchObject({
        message: expect.stringContaining('Failed to read todo'),
      });
    });
  });

  describe('findNote', () => {
    it('returns the first note row', async() => {
      const note = {
        preset: 'steps',
        prompt: null,
        answer: '1. Pack',
        updated_at: '2026-01-01',
      };
      mockSql.mockResolvedValue([note]);
      expect(await findNote('1', 'user-1')).toEqual(note);
    });

    it('returns null when no note exists', async() => {
      mockSql.mockResolvedValue([]);
      expect(await findNote('1', 'user-1')).toBeNull();
    });

    it('wraps sql errors in DatabaseException', async() => {
      mockSql.mockRejectedValue(new Error('timeout'));
      await expect(findNote('1', 'user-1')).rejects.toMatchObject({
        message: expect.stringContaining('Failed to read AI note'),
      });
    });
  });

  describe('saveNote', () => {
    it('returns the saved note row', async() => {
      const note = {
        preset: 'tips',
        prompt: 'quick',
        answer: 'do x',
        updated_at: '2026-01-02',
      };
      mockSql.mockResolvedValue([note]);
      const result = await saveNote('1', 'user-1', {
        preset: 'tips',
        prompt: 'quick',
        answer: 'do x',
        model: 'amazon.nova-lite-v1:0',
      });
      expect(result).toEqual(note);
    });

    it('wraps sql errors in DatabaseException', async() => {
      mockSql.mockRejectedValue(new Error('unique violation'));
      await expect(
        saveNote('1', 'user-1', {
          preset: null,
          prompt: null,
          answer: 'x',
          model: 'model',
        })
      ).rejects.toMatchObject({
        message: expect.stringContaining('Failed to save AI note'),
      });
    });
  });

  describe('countUsageToday', () => {
    it('returns the count from the row', async() => {
      mockSql.mockResolvedValue([{ count: 4 }]);
      expect(await countUsageToday('user-1')).toBe(4);
    });

    it('returns 0 when no row exists', async() => {
      mockSql.mockResolvedValue([]);
      expect(await countUsageToday('user-1')).toBe(0);
    });

    it('wraps sql errors in DatabaseException', async() => {
      mockSql.mockRejectedValue(new Error('db down'));
      await expect(countUsageToday('user-1')).rejects.toMatchObject({
        message: expect.stringContaining('Failed to read AI usage'),
      });
    });
  });

  describe('reserveUsage', () => {
    it('returns the row when quota is available', async() => {
      const row = { count: 3, usage_date: '2026-01-15' };
      mockSql.mockResolvedValue([row]);
      expect(await reserveUsage('user-1', 10)).toEqual(row);
    });

    it('returns null when the quota is exhausted', async() => {
      mockSql.mockResolvedValue([]);
      expect(await reserveUsage('user-1', 10)).toBeNull();
    });

    it('wraps sql errors in DatabaseException', async() => {
      mockSql.mockRejectedValue(new Error('lock timeout'));
      await expect(reserveUsage('user-1', 10)).rejects.toMatchObject({
        message: expect.stringContaining('Failed to reserve AI usage'),
      });
    });
  });

  describe('releaseUsage', () => {
    it('calls sql without throwing on success', async() => {
      mockSql.mockResolvedValue([]);
      await expect(
        releaseUsage('user-1', '2026-01-15', 3)
      ).resolves.toBeUndefined();
    });

    it('wraps sql errors in DatabaseException', async() => {
      mockSql.mockRejectedValue(new Error('update failed'));
      await expect(
        releaseUsage('user-1', '2026-01-15', 3)
      ).rejects.toMatchObject({
        message: expect.stringContaining('Failed to release AI usage'),
      });
    });
  });
});
