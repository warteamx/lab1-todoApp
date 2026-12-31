export const AI_PRESETS = ['steps', 'solutions', 'tips'] as const;

export type AiPreset = (typeof AI_PRESETS)[number];

export interface TodoAiNote {
  preset: AiPreset | null;
  prompt: string | null;
  answer: string;
  updated_at: Date | string;
}

export interface TodoAiState {
  note: TodoAiNote | null;
  remaining: number;
  limit: number;
}
