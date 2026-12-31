import * as repository from '../../../infrastructure/repositories/todoAi.repository';
import { generateText } from '../../../infrastructure/ai/bedrock.client';
import { config } from '../../../infrastructure/config';
import {
  AiServiceException,
  NotFoundException,
  TooManyRequestsException,
  ValidationException,
} from '../../../common/exceptions';
import logger from '../../../common/utils/logger';
import { AI_PRESETS, AiPreset, TodoAiState } from '../entities/todoAi.entity';

export const AI_DAILY_LIMIT = 10;
export const AI_PROMPT_MAX_LENGTH = 300;
const TASK_MAX_LENGTH = 1000;

const PRESET_INSTRUCTIONS: Record<AiPreset, string> = {
  steps: 'Divide this task into small, ordered steps.',
  solutions: 'Suggest a few different ways to solve this task.',
  tips: 'Give short practical tips and pitfalls to avoid for this task.',
};

const SYSTEM_PROMPT = [
  'You help a user make progress on one item of their to-do list.',
  'Answer in the language of the task and the user\'s own note, even though other instructions are in English.',
  'Be concise and practical.',
  'Use plain text only, without Markdown headings or bold; simple numbered or dashed lists are fine.',
].join(' ');

const parseTodoId = (id: unknown): string => {
  if (typeof id !== 'string' || !/^\d{1,18}$/.test(id)) {
    throw new ValidationException('Invalid todo id');
  }
  return id;
};

const parseRequest = (body: unknown) => {
  const { preset, prompt } = (body ?? {}) as Record<string, unknown>;

  if (preset != null && !AI_PRESETS.includes(preset as AiPreset)) {
    throw new ValidationException(
      `preset must be one of: ${AI_PRESETS.join(', ')}`
    );
  }
  if (prompt != null && typeof prompt !== 'string') {
    throw new ValidationException('prompt must be a string');
  }

  const text = (prompt as string | undefined)?.trim() || null;
  if (text && text.length > AI_PROMPT_MAX_LENGTH) {
    throw new ValidationException(
      `prompt must be at most ${AI_PROMPT_MAX_LENGTH} characters`
    );
  }
  if (!preset && !text) {
    throw new ValidationException('A preset or a prompt is required');
  }

  return { preset: (preset as AiPreset | undefined) ?? null, prompt: text };
};

const getTask = async(todoId: string, userId: string): Promise<string> => {
  const task = await repository.findTaskText(todoId, userId);
  if (task === null) {
    throw new NotFoundException('Todo not found or not owned by user');
  }
  return task;
};

export const todoAiService = {
  async getState(id: unknown, userId: string): Promise<TodoAiState> {
    const todoId = parseTodoId(id);
    await getTask(todoId, userId);
    const [note, used] = await Promise.all([
      repository.findNote(todoId, userId),
      repository.countUsageToday(userId),
    ]);
    return {
      note,
      remaining: Math.max(0, AI_DAILY_LIMIT - used),
      limit: AI_DAILY_LIMIT,
    };
  },

  async ask(id: unknown, userId: string, body: unknown): Promise<TodoAiState> {
    const todoId = parseTodoId(id);
    const { preset, prompt } = parseRequest(body);
    const task = await getTask(todoId, userId);

    const usage = await repository.reserveUsage(userId, AI_DAILY_LIMIT);
    if (!usage) {
      throw new TooManyRequestsException(
        `Daily AI limit of ${AI_DAILY_LIMIT} requests reached. Try again tomorrow.`
      );
    }

    const userMessage = [
      `<task>${task.slice(0, TASK_MAX_LENGTH)}</task>`,
      preset && `<request>${PRESET_INSTRUCTIONS[preset]}</request>`,
      prompt && `<user_note>${prompt}</user_note>`,
    ]
      .filter(Boolean)
      .join('\n');

    let answer: string;
    try {
      answer = await generateText(SYSTEM_PROMPT, userMessage);
    } catch (error) {
      logger.error('Bedrock request failed', {
        todo_id: todoId,
        reason: (error as Error).message,
      });
      await repository.releaseUsage(userId, usage.usage_date, usage.count);
      throw new AiServiceException();
    }

    let note;
    try {
      note = await repository.saveNote(todoId, userId, {
        preset,
        prompt,
        answer,
        model: config.bedrockModelId,
      });
    } catch (error) {
      logger.error('saveNote failed after successful Bedrock call', {
        todo_id: todoId,
        reason: (error as Error).message,
      });
      await repository.releaseUsage(userId, usage.usage_date, usage.count);
      throw error;
    }

    return {
      note,
      remaining: Math.max(0, AI_DAILY_LIMIT - usage.count),
      limit: AI_DAILY_LIMIT,
    };
  },
};
