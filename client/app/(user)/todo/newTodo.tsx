import React, { useState } from 'react';
import { ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Todo, useCreateTodo } from '@/api/todo.api';
import { useTheme } from '@/providers/themeProvider';
import { View } from '@/components/ui/View/View';
import { Text } from '@/components/ui/Text/Text';
import { Button } from '@/components/ui/Button/Button';
import { TextInput } from '@/components/ui/Input/Input';
import {
  CONTENT_MAX_WIDTH,
  IMPORTANCE_LABELS,
  STATUS_LABELS,
} from '@/constants/todo';

export default function NewTodoTab() {
  const [task, setTask] = useState('');
  const [importance, setImportance] = useState<Todo['importance']>('medium');
  const [status, setStatus] = useState<Todo['status']>('pending');
  const { mutate, isPending, error } = useCreateTodo();
  const { theme } = useTheme();
  const router = useRouter();

  const handleAddTodo = () => {
    if (!task.trim()) return;
    mutate(
      {
        task,
        is_complete: status === 'completed',
        importance,
        status,
      },
      {
        onSuccess: () => {
          setTask('');
          setImportance('medium');
          setStatus('pending');
          if (router.canGoBack()) router.back();
          else router.replace('/(user)/todo');
        },
      }
    );
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      keyboardShouldPersistTaps="handled"
    >
      <View
        padding="lg"
        width="100%"
        maxWidth={CONTENT_MAX_WIDTH}
        alignSelf="center"
        style={{ gap: 20 }}
      >
        <TextInput
          label="Task"
          value={task}
          onChangeText={setTask}
          placeholder="Enter your task..."
          variant="outline"
          size="medium"
        />

        <View>
          <Text
            variant="labelMedium"
            color="textSecondary"
            style={{ marginBottom: 8 }}
          >
            Importance
          </Text>
          <View flexDirection="row" style={{ gap: 8 }}>
            {(['low', 'medium', 'high'] as const).map(level => (
              <Button
                key={level}
                title={IMPORTANCE_LABELS[level]}
                size="small"
                variant={importance === level ? 'primary' : 'outline'}
                onPress={() => setImportance(level)}
              />
            ))}
          </View>
        </View>

        <View>
          <Text
            variant="labelMedium"
            color="textSecondary"
            style={{ marginBottom: 8 }}
          >
            Status
          </Text>
          <View flexDirection="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            {(['pending', 'in_progress', 'completed'] as const).map(
              nextStatus => (
                <Button
                  key={nextStatus}
                  title={STATUS_LABELS[nextStatus]}
                  size="small"
                  variant={status === nextStatus ? 'primary' : 'outline'}
                  onPress={() => setStatus(nextStatus)}
                />
              )
            )}
          </View>
        </View>

        {error && (
          <Text variant="bodyMedium" color="error">
            {(error as Error).message}
          </Text>
        )}

        <View alignItems="flex-end">
          <Button
            title="Add ToDo Task"
            onPress={handleAddTodo}
            disabled={isPending || !task.trim()}
            loading={isPending}
          />
        </View>
      </View>
    </ScrollView>
  );
}
