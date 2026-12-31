import sql from '../database/postgres';
import { AiPreset, TodoAiNote } from '../../domain/todo/entities/todoAi.entity';
import { DatabaseException } from '../../common/exceptions';

const run = async <T>(action: string, query: () => Promise<T>): Promise<T> => {
  try {
    return await query();
  } catch (error) {
    throw new DatabaseException(`Failed to ${action}: ${error}`);
  }
};

export const findTaskText = (todoId: string, userId: string) =>
  run('read todo', async() => {
    const rows = await sql<Array<{ task: string | null }>>`
      SELECT
        task
      FROM
        todos
      WHERE
        id = ${todoId}
        AND user_id = ${userId}
    `;
    return rows.length ? (rows[0].task ?? '') : null;
  });

export const findNote = (todoId: string, userId: string) =>
  run('read AI note', async() => {
    const rows = await sql<TodoAiNote[]>`
      SELECT
        preset,
        prompt,
        answer,
        updated_at
      FROM
        todo_ai_notes
      WHERE
        todo_id = ${todoId}
        AND user_id = ${userId}
    `;
    return rows[0] ?? null;
  });

export const saveNote = (
  todoId: string,
  userId: string,
  note: {
    preset: AiPreset | null;
    prompt: string | null;
    answer: string;
    model: string;
  }
) =>
  run('save AI note', async() => {
    const rows = await sql<TodoAiNote[]>`
      INSERT INTO todo_ai_notes (todo_id, user_id, preset, prompt, answer, model)
        VALUES (${todoId}, ${userId}, ${note.preset}, ${note.prompt}, ${note.answer}, ${note.model})
      ON CONFLICT (todo_id, user_id)
        DO UPDATE SET
          preset = EXCLUDED.preset, prompt = EXCLUDED.prompt, answer = EXCLUDED.answer, model = EXCLUDED.model, updated_at = NOW()
        RETURNING
          preset, prompt, answer, updated_at
    `;
    return rows[0];
  });

export const countUsageToday = (userId: string) =>
  run('read AI usage', async() => {
    const rows = await sql<Array<{ count: number }>>`
      SELECT
        count
      FROM
        ai_usage
      WHERE
        user_id = ${userId}
        AND usage_date = (NOW() AT TIME ZONE 'utc')::date
    `;
    return rows[0]?.count ?? 0;
  });

/** Atomically takes one request from today's quota; null when none is left. */
export const reserveUsage = (userId: string, limit: number) =>
  run('reserve AI usage', async() => {
    const rows = await sql<Array<{ count: number; usage_date: string }>>`
      INSERT INTO ai_usage AS u (user_id, usage_date, count)
      VALUES (${userId}, (NOW() AT TIME ZONE 'utc')::date, 1)
      ON CONFLICT (user_id, usage_date)
      DO UPDATE SET count = u.count + 1 WHERE u.count < ${limit}
      RETURNING count, usage_date::text AS usage_date
    `;
    return rows[0] ?? null;
  });

export const releaseUsage = (
  userId: string,
  usageDate: string,
  reservedCount: number
) =>
  run('release AI usage', async() => {
    await sql`
      UPDATE ai_usage SET count = count - 1
      WHERE user_id = ${userId} AND usage_date = ${usageDate}::date AND count = ${reservedCount}
    `;
  });
