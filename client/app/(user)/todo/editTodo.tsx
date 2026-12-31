import React, { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Switch } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Todo, useTodos, useUpdateTodo, useDeleteTodo } from '@/api/todo.api';
import { useTheme } from '@/providers/themeProvider';
import { View } from '@/components/ui/View/View';
import { Text } from '@/components/ui/Text/Text';
import { TextInput } from '@/components/ui/Input/Input';
import { Button } from '@/components/ui/Button/Button';
import { AiHelp } from '@/components/modules/AiHelp';

export default function EditTodoTab() {
  const params = useLocalSearchParams();
  const { id: rawId } = params || {};
  const id = Array.isArray(rawId) ? rawId[0] : rawId;
  const { data: todos } = useTodos();
  const todo = todos?.find(t => String(t.id) === String(id));

  if (!todo) {
    return (
      <View flex={1} justifyContent="center" alignItems="center" padding="lg">
        <Text variant="bodyMedium" color="textPrimary">
          ToDo not found
        </Text>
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
  const [isCompleted, setIsCompleted] = useState(todo.is_complete);
  const [importance, setImportance] = useState<'low' | 'medium' | 'high'>(
    todo.importance ?? 'medium'
  );
  const [status, setStatus] = useState<'pending' | 'in_progress' | 'completed'>(
    todo.status ?? 'pending'
  );
  const updateTodo = useUpdateTodo();
  const deleteTodo = useDeleteTodo();

  const handleUpdate = () => {
    if (!task.trim()) {
      setTaskError('Task is required');
      return;
    }
    updateTodo.mutate(
      {
        id: String(id),
        task,
        is_complete: isCompleted || status === 'completed',
        importance,
        status,
      },
      {
        onSuccess: () => router.back(),
        onError: err => Alert.alert('Error', (err as Error).message),
      }
    );
  };

  const handleDelete = () => {
    deleteTodo.mutate(String(id), {
      onSuccess: () => router.back(),
      onError: err => Alert.alert('Error', (err as Error).message),
    });
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ flexGrow: 1 }}
      keyboardShouldPersistTaps="handled"
    >
      <View padding="lg">
        <Text
          variant="headlineMedium"
          color="textPrimary"
          style={{ marginBottom: 24 }}
        >
          Edit ToDo
        </Text>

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

          <View flexDirection="row" alignItems="center" style={{ gap: 12 }}>
            <Switch
              value={isCompleted}
              onValueChange={value => {
                setIsCompleted(value);
                setStatus(value ? 'completed' : 'pending');
              }}
              trackColor={{
                false: theme.colors.neutral300,
                true: theme.colors.interactive,
              }}
              thumbColor={
                isCompleted ? theme.colors.surface : theme.colors.neutral100
              }
            />
            <Text variant="bodyMedium" color="textPrimary">
              {isCompleted ? 'Completed' : 'Pending'}
            </Text>
          </View>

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
                  title={level}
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
                    title={nextStatus}
                    size="small"
                    variant={status === nextStatus ? 'primary' : 'outline'}
                    onPress={() => {
                      setStatus(nextStatus);
                      setIsCompleted(nextStatus === 'completed');
                    }}
                  />
                )
              )}
            </View>
          </View>

          <Button
            title="Save Changes"
            variant="primary"
            size="large"
            fullWidth
            onPress={handleUpdate}
            disabled={updateTodo.isPending}
            loading={updateTodo.isPending}
          />

          <Button
            title="Delete ToDo"
            variant="secondary"
            size="large"
            fullWidth
            onPress={handleDelete}
            disabled={deleteTodo.isPending}
            loading={deleteTodo.isPending}
          />

          {(updateTodo.isPending || deleteTodo.isPending) && (
            <View alignItems="center" marginTop="md">
              <ActivityIndicator size="large" />
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}
