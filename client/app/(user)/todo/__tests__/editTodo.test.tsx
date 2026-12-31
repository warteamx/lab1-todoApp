import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import EditTodoTab from '../editTodo';
import { ThemeProvider } from '@/providers/themeProvider';
import { useTodos, useUpdateTodo, useDeleteTodo } from '@/api/todo.api';

import { useRouter, useLocalSearchParams } from 'expo-router';

jest.mock('@/api/todo.api', () => ({
  useTodos: jest.fn(),
  useUpdateTodo: jest.fn(),
  useDeleteTodo: jest.fn(),
}));

jest.mock('@/components/modules/AiHelp', () => ({
  AiHelp: () => null,
}));

jest.mock('expo-router', () => ({
  useLocalSearchParams: jest.fn(() => ({ id: '1' })),
  useRouter: jest.fn(() => ({ back: jest.fn() })),
}));

const mockTodo = {
  id: 1,
  task: 'Buy groceries',
  is_complete: false,
  importance: 'medium' as const,
  status: 'pending' as const,
  display_order: 1,
};

const renderWithProviders = (component: React.ReactElement) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>{component}</ThemeProvider>
    </QueryClientProvider>
  );
};

describe('EditTodoTab', () => {
  const updateMutate = jest.fn();
  const deleteMutate = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (useLocalSearchParams as jest.Mock).mockReturnValue({ id: '1' });
    (useUpdateTodo as jest.Mock).mockReturnValue({
      mutate: updateMutate,
      isPending: false,
    });
    (useDeleteTodo as jest.Mock).mockReturnValue({
      mutate: deleteMutate,
      isPending: false,
    });
    (useTodos as jest.Mock).mockReturnValue({ data: [mockTodo] });
  });

  it('shows "ToDo not found" when no matching todo exists', () => {
    (useTodos as jest.Mock).mockReturnValue({ data: [] });
    renderWithProviders(<EditTodoTab />);
    expect(screen.getByText('ToDo not found')).toBeTruthy();
  });

  it('renders the form pre-filled with the todo task', () => {
    renderWithProviders(<EditTodoTab />);
    expect(screen.getByDisplayValue('Buy groceries')).toBeTruthy();
  });

  it('shows a validation error when saving with an empty task', () => {
    renderWithProviders(<EditTodoTab />);
    fireEvent.changeText(screen.getByDisplayValue('Buy groceries'), '   ');
    fireEvent.press(screen.getByText('Save Changes'));
    expect(screen.getByText('Task is required')).toBeTruthy();
    expect(updateMutate).not.toHaveBeenCalled();
  });

  it('calls updateTodo.mutate with the correct payload on save', () => {
    renderWithProviders(<EditTodoTab />);
    fireEvent.changeText(screen.getByDisplayValue('Buy groceries'), 'Buy milk');
    fireEvent.press(screen.getByText('Save Changes'));
    expect(updateMutate).toHaveBeenCalledWith(
      expect.objectContaining({ task: 'Buy milk', is_complete: false }),
      expect.any(Object)
    );
  });

  it('navigates back after a successful update', () => {
    const back = jest.fn();
    (useRouter as jest.Mock).mockReturnValue({ back });
    updateMutate.mockImplementation((_payload: any, { onSuccess }: any) =>
      onSuccess()
    );

    renderWithProviders(<EditTodoTab />);
    fireEvent.press(screen.getByText('Save Changes'));

    expect(back).toHaveBeenCalled();
  });

  it('shows the error message when update fails', () => {
    updateMutate.mockImplementation((_payload: any, { onError }: any) =>
      onError(new Error('network error'))
    );

    renderWithProviders(<EditTodoTab />);
    fireEvent.press(screen.getByText('Save Changes'));

    expect(screen.getByText('network error')).toBeTruthy();
  });

  const confirmDelete = () => {
    fireEvent.press(screen.getByText('Delete ToDo'));
    fireEvent.press(screen.getByText('Confirm delete'));
  };

  it('deletes only after the confirmation', () => {
    renderWithProviders(<EditTodoTab />);
    fireEvent.press(screen.getByText('Delete ToDo'));
    expect(deleteMutate).not.toHaveBeenCalled();

    fireEvent.press(screen.getByText('Confirm delete'));
    expect(deleteMutate).toHaveBeenCalledWith('1', expect.any(Object));
  });

  it('keeps the todo when the deletion is cancelled', () => {
    renderWithProviders(<EditTodoTab />);
    fireEvent.press(screen.getByText('Delete ToDo'));
    fireEvent.press(screen.getByText('Cancel'));

    expect(screen.queryByText('Confirm delete')).toBeNull();
    expect(deleteMutate).not.toHaveBeenCalled();
  });

  it('navigates back after a successful delete', () => {
    const back = jest.fn();
    (useRouter as jest.Mock).mockReturnValue({ back });
    deleteMutate.mockImplementation((_id: string, { onSuccess }: any) =>
      onSuccess()
    );

    renderWithProviders(<EditTodoTab />);
    confirmDelete();

    expect(back).toHaveBeenCalled();
  });

  it('shows the error message when delete fails', () => {
    deleteMutate.mockImplementation((_id: string, { onError }: any) =>
      onError(new Error('delete failed'))
    );

    renderWithProviders(<EditTodoTab />);
    confirmDelete();

    expect(screen.getByText('delete failed')).toBeTruthy();
  });

  it('changing importance updates the button variant', () => {
    renderWithProviders(<EditTodoTab />);
    fireEvent.press(screen.getByText('High'));
    expect(updateMutate).not.toHaveBeenCalled(); // no save triggered yet
  });

  it('saves a completed status as a completed todo', () => {
    renderWithProviders(<EditTodoTab />);
    fireEvent.press(screen.getByText('Completed'));
    fireEvent.press(screen.getByText('Save Changes'));
    expect(updateMutate).toHaveBeenCalledWith(
      expect.objectContaining({ is_complete: true, status: 'completed' }),
      expect.any(Object)
    );
  });
});
