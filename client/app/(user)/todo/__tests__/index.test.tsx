import React from 'react';
import { fireEvent, screen, render } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import TodoIndexTab from '../index';
import { ThemeProvider } from '@/providers/themeProvider';
import { useTodos, useUpdateTodo } from '@/api/todo.api';

jest.mock('@/api/todo.api', () => ({
  useTodos: jest.fn(),
  useUpdateTodo: jest.fn(),
}));

jest.mock('expo-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const mockedUseTodos = useTodos as jest.MockedFunction<typeof useTodos>;
const mockedUseUpdateTodo = useUpdateTodo as jest.MockedFunction<
  typeof useUpdateTodo
>;

const renderWithProviders = (component: React.ReactElement) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>{component}</ThemeProvider>
    </QueryClientProvider>
  );
};

describe('TodoIndexTab filters toggle', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockedUseTodos.mockReturnValue({
      data: [],
      isLoading: false,
      error: null,
    } as ReturnType<typeof useTodos>);

    mockedUseUpdateTodo.mockReturnValue({
      mutate: jest.fn(),
      mutateAsync: jest.fn(),
    } as ReturnType<typeof useUpdateTodo>);
  });

  it('hides filters by default and shows them when pressing Filter', () => {
    renderWithProviders(<TodoIndexTab />);

    expect(screen.getByText('▶ Filter')).toBeTruthy();
    expect(screen.queryByText('View')).toBeNull();
    expect(screen.queryByText('Importance')).toBeNull();
    expect(screen.queryByText('Status')).toBeNull();

    fireEvent.press(screen.getByText('▶ Filter'));

    expect(screen.getByText('▼ Filter')).toBeTruthy();
    expect(screen.getByText('View')).toBeTruthy();
    expect(screen.getByText('Importance')).toBeTruthy();
    expect(screen.getByText('Status')).toBeTruthy();
  });

  it('shows every pending task by default', () => {
    renderWithProviders(<TodoIndexTab />);

    expect(mockedUseTodos).toHaveBeenCalledWith({
      view: undefined,
      status: 'pending',
      importance: undefined,
      limit: 300,
    });
  });

  it('previews the AI answer and expands it on demand', () => {
    const answer = '1. Pick a place\n2. Book it\n3. Pack';
    mockedUseTodos.mockReturnValue({
      data: [
        {
          id: 1,
          task: 'Plan trip',
          is_complete: false,
          importance: 'high',
          status: 'pending',
          display_order: 1,
          ai_answer: answer,
        },
      ],
      isLoading: false,
      error: null,
    } as unknown as ReturnType<typeof useTodos>);

    renderWithProviders(<TodoIndexTab />);

    expect(screen.getByText(`✨ ${answer}`).props.numberOfLines).toBe(2);

    fireEvent.press(screen.getByText('More ▾'));

    expect(
      screen.getByText(`✨ ${answer}`).props.numberOfLines
    ).toBeUndefined();
  });
});
