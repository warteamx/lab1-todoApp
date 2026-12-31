import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockSend = vi.hoisted(() => vi.fn());

vi.mock('@aws-sdk/client-bedrock-runtime', () => ({
  BedrockRuntimeClient: vi.fn(() => ({ send: mockSend })),
  ConverseCommand: vi.fn(input => input),
}));

vi.mock('../../infrastructure/config', () => ({
  config: { bedrockModelId: 'amazon.nova-lite-v1:0' },
}));

import { generateText } from '../../infrastructure/ai/bedrock.client';

describe('bedrock.client — generateText', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns joined and trimmed text from content blocks', async() => {
    mockSend.mockResolvedValue({
      output: {
        message: {
          content: [{ text: '1. Pack ' }, { text: '2. Move' }],
        },
      },
    });

    const result = await generateText('system prompt', 'user message');
    expect(result).toBe('1. Pack 2. Move');
  });

  it('trims whitespace from the final answer', async() => {
    mockSend.mockResolvedValue({
      output: { message: { content: [{ text: '  answer  ' }] } },
    });

    expect(await generateText('sys', 'msg')).toBe('answer');
  });

  it('throws when content array is empty', async() => {
    mockSend.mockResolvedValue({
      output: { message: { content: [] } },
    });

    await expect(generateText('sys', 'msg')).rejects.toThrow(
      'Bedrock returned an empty answer'
    );
  });

  it('throws when output is missing', async() => {
    mockSend.mockResolvedValue({});

    await expect(generateText('sys', 'msg')).rejects.toThrow(
      'Bedrock returned an empty answer'
    );
  });

  it('propagates SDK errors unchanged', async() => {
    mockSend.mockRejectedValue(new Error('ThrottlingException'));

    await expect(generateText('sys', 'msg')).rejects.toThrow(
      'ThrottlingException'
    );
  });
});
