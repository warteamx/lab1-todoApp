import React, { useState } from 'react';
import { useAskTodoAi, useTodoAi, AiPreset } from '@/api/todoAi.api';
import { View } from '@/components/ui/View/View';
import { Text } from '@/components/ui/Text/Text';
import { TextInput } from '@/components/ui/Input/Input';
import { Button } from '@/components/ui/Button/Button';

const PRESETS: { value: AiPreset; label: string }[] = [
  { value: 'steps', label: 'Break into steps' },
  { value: 'solutions', label: 'Suggest solutions' },
  { value: 'tips', label: 'Tips' },
];

const PROMPT_MAX_LENGTH = 300;

type AiHelpProps = {
  todoId: string;
  hasUnsavedEdits?: boolean;
};

export function AiHelp({ todoId, hasUnsavedEdits = false }: AiHelpProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [preset, setPreset] = useState<AiPreset>();
  const [prompt, setPrompt] = useState('');
  const { data, error: loadError } = useTodoAi(todoId);
  const askAi = useAskTodoAi(todoId);

  const limitReached = data?.remaining === 0;
  const error = askAi.error ?? loadError;

  return (
    <View style={{ gap: 12 }}>
      <Button
        title="✨AI"
        variant="outline"
        size="small"
        style={{ alignSelf: 'flex-start' }}
        onPress={() => setIsOpen(open => !open)}
      />

      {isOpen && (
        <View style={{ gap: 12 }}>
          <View flexDirection="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            {PRESETS.map(({ value, label }) => (
              <Button
                key={value}
                title={label}
                size="small"
                variant={preset === value ? 'primary' : 'outline'}
                onPress={() =>
                  setPreset(current => (current === value ? undefined : value))
                }
              />
            ))}
          </View>

          <TextInput
            label="Your question (optional)"
            placeholder="E.g. I only have one weekend"
            value={prompt}
            onChangeText={setPrompt}
            maxLength={PROMPT_MAX_LENGTH}
            variant="outline"
            multiline
          />

          {hasUnsavedEdits && (
            <Text variant="bodySmall" color="textSecondary">
              AI uses the saved task. Save your changes first to include them.
            </Text>
          )}

          <Button
            title="Ask AI"
            variant="primary"
            size="small"
            style={{ alignSelf: 'flex-start' }}
            onPress={() =>
              askAi.mutate({ preset, prompt: prompt.trim() || undefined })
            }
            disabled={
              askAi.isPending || limitReached || (!preset && !prompt.trim())
            }
            loading={askAi.isPending}
          />

          {data && (
            <Text variant="bodySmall" color="textSecondary">
              {limitReached
                ? 'Daily AI limit reached. Try again tomorrow.'
                : `${data.remaining} of ${data.limit} AI requests left today`}
            </Text>
          )}

          {error && (
            <Text variant="bodySmall" color="error">
              {error.message}
            </Text>
          )}
        </View>
      )}

      {data?.note && (
        <View
          backgroundColor="surface"
          padding="md"
          borderRadius="md"
          borderWidth={1}
          borderColor="neutral300"
        >
          <Text variant="labelMedium" color="textSecondary">
            ✨ AI suggestion
          </Text>
          <Text variant="bodyMedium" color="textPrimary" selectable>
            {data.note.answer}
          </Text>
        </View>
      )}
    </View>
  );
}
