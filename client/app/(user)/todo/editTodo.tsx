import React, { useState } from 'react';
import { ActivityIndicator, ScrollView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Todo, useTodos, useUpdateTodo, useDeleteTodo } from '@/api/todo.api';
import { useTheme } from '@/providers/themeProvider';
import { View } from '@/components/ui/View/View';
import { Text } from '@/components/ui/Text/Text';
import { TextInput } from '@/components/ui/Input/Input';
import { Button } from '@/components/ui/Button/Button';
import { AiHelp } from '@/components/modules/AiHelp';
import {
  CONTENT_MAX_WIDTH,
  IMPORTANCE_LABELS,
  STATUS_LABELS,
} from '@/constants/todo';

export default function EditTodoTab() {
  const params = useLocalSearchParams();
  const { id: rawId } = params || {};
  const id = Array.isArray(rawId) ? rawId[0] : rawId;
  // 200 is the largest page the API serves.
  const { data: todos, isLoading, error } = useTodos({ limit: 200 });
  const todo = todos?.find(t => String(t.id) === String(id));

  if (!todo) {
    return (
      <View flex={1} justifyContent="center" alignItems="center" padding="lg">
        {isLoading ? (
          <ActivityIndicator size="large" />
        ) : (
          <Text variant="bodyMedium" color={error ? 'error' : 'textPrimary'}>
            {error ? error.message : 'ToDo not found'}
          </Text>
        )}
      </View>
    );
  }

  return <EditTodoForm key={String(todo.id)} todo={todo} />;
}

function EditTodoForm({ todo }: { todo: Todo }) {
  const router = useRouter();
  const { theme } = useTheme();
  const id = String(todo.id);
  const [task, setTask] = useState(todo.task);
  const [taskError, setTaskError] = useState('');
  const [requestError, setRequestError] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [importance, setImportance] = useState<Todo['importance']>(
    todo.importance ?? 'medium'
  );
  const [status, setStatus] = useState<Todo['status']>(
    todo.status ?? 'pending'
  );
  const updateTodo = useUpdateTodo();
  const deleteTodo = useDeleteTodo();

  const handleUpdate = () => {
    if (!task.trim()) {
      setTaskError('Task is required');
      return;
    }
    setRequestError('');
    updateTodo.mutate(
      {
        id: String(id),
        task,
        is_complete: status === 'completed',
        importance,
        status,
      },
      {
        onSuccess: () => router.back(),
        onError: err => setRequestError((err as Error).message),
      }
    );
  };

  const handleDelete = () => {
    setRequestError('');
    deleteTodo.mutate(String(id), {
      onSuccess: () => router.back(),
      onError: err => setRequestError((err as Error).message),
    });
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ flexGrow: 1 }}
      keyboardShouldPersistTaps="handled"
    >
      <View
        padding="lg"
        width="100%"
        maxWidth={CONTENT_MAX_WIDTH}
        alignSelf="center"
      >
        <View style={{ gap: 20 }}>
          <TextInput
            label="Task"
            value={task}
            onChangeText={value => {
              setTask(value);
              setTaskError('');
            }}
            errorText={taskError}
            placeholder="Edit task"
            variant="outline"
            size="medium"
          />

          <AiHelp todoId={String(id)} hasUnsavedEdits={task !== todo.task} />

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

          {!!requestError && (
            <Text variant="bodyMedium" color="error">
              {requestError}
            </Text>
          )}

          <View
            flexDirection="row"
            justifyContent="space-between"
            alignItems="center"
            style={{ gap: 8, flexWrap: 'wrap' }}
          >
            {confirmingDelete ? (
              <View flexDirection="row" style={{ gap: 8 }}>
                <Button
                  title="Confirm delete"
                  variant="danger"
                  onPress={handleDelete}
                  disabled={deleteTodo.isPending}
                  loading={deleteTodo.isPending}
                />
                <Button
                  title="Cancel"
                  variant="ghost"
                  onPress={() => setConfirmingDelete(false)}
                />
              </View>
            ) : (
              <Button
                title="Delete ToDo"
                variant="ghost"
                textColor="error"
                onPress={() => setConfirmingDelete(true)}
              />
            )}
            <Button
              title="Save Changes"
              onPress={handleUpdate}
              disabled={updateTodo.isPending}
              loading={updateTodo.isPending}
            />
          </View>
        </View>
      </View>
    </ScrollView>
  );
}
