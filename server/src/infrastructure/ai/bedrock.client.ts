import {
  BedrockRuntimeClient,
  ConverseCommand,
} from '@aws-sdk/client-bedrock-runtime';
import { config } from '../config';

// Must stay below the 29s API Gateway limit
const TIMEOUT_MS = 20_000;
const MAX_TOKENS = 600;

const client = new BedrockRuntimeClient({
  region: process.env.AWS_REGION || 'eu-north-1',
});

export async function generateText(
  system: string,
  userMessage: string
): Promise<string> {
  const response = await client.send(
    new ConverseCommand({
      modelId: config.bedrockModelId,
      system: [{ text: system }],
      messages: [{ role: 'user', content: [{ text: userMessage }] }],
      inferenceConfig: { maxTokens: MAX_TOKENS, temperature: 0.4 },
    }),
    { abortSignal: AbortSignal.timeout(TIMEOUT_MS) }
  );

  const text = response.output?.message?.content
    ?.map(block => block.text ?? '')
    .join('')
    .trim();

  if (!text) {
    throw new Error('Bedrock returned an empty answer');
  }
  return text;
}
