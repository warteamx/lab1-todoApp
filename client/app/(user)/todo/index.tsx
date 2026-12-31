import React, { useMemo } from 'react';
import { ActivityIndicator, FlatList } from 'react-native';
import { Link } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { Todo, useTodos, useUpdateTodo } from '@/api/todo.api';
import { View } from '@/components/ui/View/View';
import { Text } from '@/components/ui/Text/Text';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { TodoCard } from '@/components/modules/TodoCard';
import {
  CONTENT_MAX_WIDTH,
  IMPORTANCE_LABELS,
  STATUS_LABELS,
} from '@/constants/todo';

type ViewMode = 'all' | 'day' | 'week' | 'month';
type StatusFilter = 'all' | Todo['status'];
type ImportanceFilter = 'all' | Todo['importance'];

const VIEW_LABELS: Record<ViewMode, string> = {
  all: 'All dates',
  day: 'Today',
  week: 'This week',
  month: 'This month',
};
const IMPORTANCE_OPTIONS = { all: 'All', ...IMPORTANCE_LABELS };
const STATUS_OPTIONS = { all: 'All', ...STATUS_LABELS };

const FILTER_BUTTON_STYLE = { marginRight: 8, marginBottom: 8 };

export default function TodoIndexTab() {
  const [showFilters, setShowFilters] = React.useState(false);
  const [viewMode, setViewMode] = React.useState<ViewMode>('all');
  const [statusFilter, setStatusFilter] =
    React.useState<StatusFilter>('pending');
  const [importanceFilter, setImportanceFilter] =
    React.useState<ImportanceFilter>('all');
  const [orderingTodoId, setOrderingTodoId] = React.useState<
    string | number | null
  >(null);
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useTodos({
    view: viewMode === 'all' ? undefined : viewMode,
    status: statusFilter === 'all' ? undefined : statusFilter,
    importance: importanceFilter === 'all' ? undefined : importanceFilter,
    limit: 300,
  });
  const updateTodo = useUpdateTodo();

  const todos = useMemo(() => data ?? [], [data]);

  // Week and month views are sorted by date, so manual order has no effect there.
  const canReorder = viewMode === 'all' || viewMode === 'day';

  const persistOrder = async(items: Todo[]) => {
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (item.display_order === index + 1) continue;
      await updateTodo.mutateAsync({
        id: item.id,
        task: item.task,
        is_complete: item.is_complete,
        status: item.status,
        importance: item.importance,
        display_order: index + 1,
      });
    }
    await queryClient.invalidateQueries({ queryKey: ['todos'] });
  };

  const moveTodo = async(sourceIndex: number, targetIndex: number) => {
    if (!canReorder) return;
    if (targetIndex < 0 || targetIndex >= todos.length) return;
    const reordered = [...todos];
    const [moved] = reordered.splice(sourceIndex, 1);
    reordered.splice(targetIndex, 0, moved);
    setOrderingTodoId(moved.id);
    try {
      await persistOrder(reordered);
    } catch {
      // Shown through updateTodo.error
    } finally {
      setOrderingTodoId(null);
    }
  };

  const handleMarkCompleted = (item: Todo) => {
    if (!item.is_complete) {
      updateTodo.mutate({
        id: item.id,
        task: item.task,
        is_complete: true,
        status: 'completed',
        importance: item.importance,
        display_order: item.display_order,
      });
    }
  };

  const activeFilters = [
    VIEW_LABELS[viewMode],
    statusFilter === 'all' ? 'Any status' : STATUS_LABELS[statusFilter],
    importanceFilter !== 'all' &&
      `${IMPORTANCE_LABELS[importanceFilter]} importance`,
  ]
    .filter(Boolean)
    .join(' · ');

  const renderFilterRow = (
    title: string,
    options: Record<string, string>,
    selected: string,
    onPress: (value: string) => void
  ) => (
    <View marginBottom="sm">
      <Text
        variant="labelMedium"
        color="textSecondary"
        style={{ marginBottom: 8 }}
      >
        {title}
      </Text>
      <View flexDirection="row" style={{ flexWrap: 'wrap' }}>
        {Object.entries(options).map(([value, label]) => (
          <Button
            key={`${title}-${value}`}
            title={label}
            size="small"
            variant={selected === value ? 'primary' : 'outline'}
            style={FILTER_BUTTON_STYLE}
            onPress={() => onPress(value)}
          />
        ))}
      </View>
    </View>
  );

  return (
    <View
      flex={1}
      padding="lg"
      width="100%"
      maxWidth={CONTENT_MAX_WIDTH}
      alignSelf="center"
    >
      <View
        flexDirection="row"
        alignItems="center"
        marginBottom="md"
        style={{ gap: 12 }}
      >
        <Button
          title={showFilters ? '▼ Filter' : '▶ Filter'}
          variant="outline"
          size="small"
          onPress={() => setShowFilters(prev => !prev)}
        />
        <View flex={1}>
          <Text variant="bodySmall" color="textSecondary">
            {activeFilters}
          </Text>
        </View>
        <Link href={'/(user)/todo/newTodo'} asChild>
          <Button title="+ Add task" size="small" />
        </Link>
      </View>

      {showFilters && (
        <Card padding="md" style={{ marginBottom: 12 }}>
          {renderFilterRow('View', VIEW_LABELS, viewMode, value =>
            setViewMode(value as ViewMode)
          )}
          {renderFilterRow(
            'Importance',
            IMPORTANCE_OPTIONS,
            importanceFilter,
            value => setImportanceFilter(value as ImportanceFilter)
          )}
          {renderFilterRow('Status', STATUS_OPTIONS, statusFilter, value =>
            setStatusFilter(value as StatusFilter)
          )}
        </Card>
      )}

      {updateTodo.error && (
        <View marginBottom="md">
          <Text variant="bodyMedium" color="error">
            {updateTodo.error.message}
          </Text>
        </View>
      )}

      {isLoading && (
        <View flex={1} justifyContent="center" alignItems="center">
          <ActivityIndicator size="large" />
        </View>
      )}

      {error && (
        <View marginBottom="md">
          <Card backgroundColor="error" padding="md">
            <Text variant="bodyMedium" color="textOnPrimary">
              Error: {error.message}
            </Text>
          </Card>
        </View>
      )}

      {!isLoading && !error && (
        <FlatList
          data={todos}
          keyExtractor={item => String(item.id)}
          renderItem={({ item, index }) => (
            <View marginBottom="md">
              <TodoCard
                todo={item}
                onComplete={() => handleMarkCompleted(item)}
                showReorder={canReorder}
                onMoveUp={
                  index === 0 || orderingTodoId !== null
                    ? undefined
                    : () => moveTodo(index, index - 1)
                }
                onMoveDown={
                  index === todos.length - 1 || orderingTodoId !== null
                    ? undefined
                    : () => moveTodo(index, index + 1)
                }
              />
            </View>
          )}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View marginTop="lg" alignItems="center">
              <Text variant="bodyMedium" color="textSecondary">
                No tasks found for selected filters.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}
