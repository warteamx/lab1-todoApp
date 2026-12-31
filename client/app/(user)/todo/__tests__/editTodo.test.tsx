import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import EditTodoTab from '../editTodo';
import { Todo, useDeleteTodo, useTodos, useUpdateTodo } from '@/api/todo.api';
import { ThemeProvider } from '@/providers/themeProvider';

jest.mock('@/api/todo.api', () => ({
  useTodos: jest.fn(),
  useUpdateTodo: jest.fn(),
  useDeleteTodo: jest.fn(),
}));
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: '1' }),
  useRouter: () => ({ back: jest.fn() }),
}));
jest.mock('@/components/modules/AiHelp', () => ({
  AiHelp: () => null,
}));

const mockUseTodos = useTodos as jest.MockedFunction<typeof useTodos>;
const mutate = jest.fn();
const todo: Todo = {
  id: 1,
  task: 'Existing task',
  is_complete: true,
  importance: 'high',
  status: 'completed',
  display_order: 1,
};

describe('EditTodoTab', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useUpdateTodo as jest.Mock).mockReturnValue({ mutate, isPending: false });
    (useDeleteTodo as jest.Mock).mockReturnValue({
      mutate: jest.fn(),
      isPending: false,
    });
  });

  it('initializes the form after loading and preserves edits when data refreshes', () => {
    mockUseTodos.mockReturnValue({ data: undefined } as ReturnType<
      typeof useTodos
    >);
    const renderForm = () => (
      <ThemeProvider>
        <EditTodoTab />
      </ThemeProvider>
    );
    const { rerender } = render(renderForm());

    mockUseTodos.mockReturnValue({ data: [todo] } as ReturnType<
      typeof useTodos
    >);
    rerender(renderForm());
    expect(screen.getByDisplayValue('Existing task')).toBeTruthy();
    fireEvent.press(screen.getByText('Save Changes'));
    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        task: 'Existing task',
        is_complete: true,
        importance: 'high',
        status: 'completed',
      }),
      expect.any(Object)
    );
    mutate.mockClear();

    fireEvent.changeText(
      screen.getByDisplayValue('Existing task'),
      'Edited task'
    );
    mockUseTodos.mockReturnValue({ data: [{ ...todo }] } as ReturnType<
      typeof useTodos
    >);
    rerender(renderForm());
    fireEvent.press(screen.getByText('Save Changes'));

    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        id: '1',
        task: 'Edited task',
        is_complete: true,
        importance: 'high',
        status: 'completed',
      }),
      expect.any(Object)
    );
  });

  it('shows an error instead of sending a blank task', () => {
    mockUseTodos.mockReturnValue({ data: [todo] } as ReturnType<
      typeof useTodos
    >);
    render(
      <ThemeProvider>
        <EditTodoTab />
      </ThemeProvider>
    );

    fireEvent.changeText(screen.getByDisplayValue('Existing task'), '   ');
    fireEvent.press(screen.getByText('Save Changes'));

    expect(screen.getByText('Task is required')).toBeTruthy();
    expect(mutate).not.toHaveBeenCalled();
  });
});
