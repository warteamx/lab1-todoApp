import React, { useState } from 'react';
import { TouchableOpacity } from 'react-native';
import { Link } from 'expo-router';
import type { Todo } from '@/api/todo.api';
import { IMPORTANCE_LABELS, STATUS_LABELS } from '@/constants/todo';
import { View } from '@/components/ui/View/View';
import { Text } from '@/components/ui/Text/Text';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';

const IMPORTANCE_COLORS = {
  low: 'info',
  medium: 'warning',
  high: 'error',
} as const;

const PREVIEW_LENGTH = 100;

const formatDate = (value?: string): string => {
  const d = new Date(value ?? '');
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

function AiPreview({ answer }: { answer: string }) {
  const [expanded, setExpanded] = useState(false);
  const canExpand =
    answer.length > PREVIEW_LENGTH || answer.split('\n').length > 2;

  return (
    <View
      marginTop="sm"
      padding="sm"
      borderRadius="md"
      borderWidth={1}
      borderColor="neutral300"
    >
      <Text
        variant="bodySmall"
        color="textSecondary"
        numberOfLines={expanded ? undefined : 2}
      >
        ✨ {answer}
      </Text>
      {canExpand && (
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => setExpanded(value => !value)}
          style={{ alignSelf: 'flex-start', paddingTop: 4 }}
        >
          <Text variant="labelMedium" color="interactive">
            {expanded ? 'Less ▴' : 'More ▾'}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

type TodoCardProps = {
  todo: Todo;
  onComplete: () => void;
  showReorder?: boolean;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
};

export function TodoCard({
  todo,
  onComplete,
  showReorder = false,
  onMoveUp,
  onMoveDown,
}: TodoCardProps) {
  const date = formatDate(todo.inserted_at ?? todo.created_at);

  return (
    <Card padding="md">
      <View flexDirection="row" alignItems="flex-start" style={{ gap: 12 }}>
        <TouchableOpacity
          accessibilityRole="checkbox"
          accessibilityLabel="Mark as completed"
          accessibilityState={{ checked: todo.is_complete }}
          disabled={todo.is_complete}
          onPress={onComplete}
          hitSlop={8}
        >
          <View
            width={24}
            height={24}
            borderRadius="sm"
            borderWidth={2}
            borderColor="interactive"
            backgroundColor={todo.is_complete ? 'interactive' : undefined}
            alignItems="center"
            justifyContent="center"
          >
            {todo.is_complete && (
              <Text variant="labelMedium" color="textOnPrimary">
                ✓
              </Text>
            )}
          </View>
        </TouchableOpacity>

        <View flex={1}>
          <Text variant="titleMedium" color="textPrimary">
            {todo.task}
          </Text>
          <View
            flexDirection="row"
            alignItems="center"
            marginTop="xs"
            style={{ gap: 8, flexWrap: 'wrap' }}
          >
            <View
              paddingHorizontal="sm"
              borderRadius="full"
              borderWidth={1}
              borderColor={IMPORTANCE_COLORS[todo.importance]}
            >
              <Text variant="labelMedium" color="textPrimary">
                {IMPORTANCE_LABELS[todo.importance]}
              </Text>
            </View>
            <Text variant="bodySmall" color="textSecondary">
              {[STATUS_LABELS[todo.status], date].filter(Boolean).join(' · ')}
            </Text>
          </View>
          {!!todo.ai_answer && <AiPreview answer={todo.ai_answer} />}
        </View>

        <View alignItems="flex-end" style={{ gap: 8 }}>
          <Link href={`/(user)/todo/editTodo?id=${todo.id}`} asChild>
            <Button title="✏️ Edit" variant="ghost" size="small" />
          </Link>
          {showReorder && (
            <View flexDirection="row" style={{ gap: 4 }}>
              <Button
                title="↑"
                accessibilityLabel="Move up"
                size="small"
                variant="outline"
                onPress={onMoveUp}
                disabled={!onMoveUp}
              />
              <Button
                title="↓"
                accessibilityLabel="Move down"
                size="small"
                variant="outline"
                onPress={onMoveDown}
                disabled={!onMoveDown}
              />
            </View>
          )}
        </View>
      </View>
    </Card>
  );
}
