import React from 'react';
import {
  fetchTodoAi,
  askTodoAi,
  TodoAiState,
  useAskTodoAi,
  useTodoAi,
} from '../todoAi.api';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useAuth } from '../../providers/authProvider';

jest.mock('../../providers/authProvider', () => ({
  useAuth: jest.fn(),
}));

jest.mock('../../constants/api', () => ({
  API_CONFIG: {
    BASE_URL: 'http://localhost:3000',
    ENDPOINTS: { TODO: '/api/todo' },
  },
}));

describe('todoAi.api', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = jest.fn();
    (useAuth as jest.Mock).mockReturnValue({ session: null });
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  const mockState: TodoAiState = {
    note: {
      preset: 'steps',
      prompt: null,
      answer: '1. Do this',
      updated_at: '2024-01-01',
    },
    remaining: 9,
    limit: 10,
  };

  describe('fetchTodoAi', () => {
    it('sends GET with Authorization header when token is provided', async() => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue(mockState),
      });

      const result = await fetchTodoAi('42', 'my-token');

      expect(result).toEqual(mockState);
      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3000/api/todo/42/ai',
        { headers: { Authorization: 'my-token' } }
      );
    });

    it('sends GET without Authorization header when no token', async() => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue(mockState),
      });

      await fetchTodoAi('42');

      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3000/api/todo/42/ai',
        { headers: {} }
      );
    });

    it('throws when the response is not ok', async() => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        json: jest.fn().mockResolvedValue({}),
      });

      await expect(fetchTodoAi('42')).rejects.toThrow('Failed to load AI help');
    });
  });

  describe('askTodoAi', () => {
    it('sends POST with correct body, Content-Type, and Authorization header', async() => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue(mockState),
      });

      const payload = { preset: 'tips' as const, prompt: 'any context' };
      const result = await askTodoAi('7', payload, 'my-token');

      expect(result).toEqual(mockState);
      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3000/api/todo/7/ai',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'my-token',
          },
          body: JSON.stringify(payload),
        }
      );
    });

    it('sends POST without Authorization when no token', async() => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue(mockState),
      });

      await askTodoAi('7', { preset: 'solutions' });

      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3000/api/todo/7/ai',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ preset: 'solutions' }),
        }
      );
    });

    it('throws when the response is not ok', async() => {
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        json: jest.fn().mockResolvedValue({}),
      });

      await expect(
        askTodoAi('7', { preset: 'steps' }, 'token')
      ).rejects.toThrow('AI request failed');
    });
  });

  describe('useTodoAi', () => {
    it('fetches AI state with the session token', async() => {
      (useAuth as jest.Mock).mockReturnValue({
        session: { access_token: 'my-token' },
      });
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue(mockState),
      });
      const queryClient = new QueryClient({
        defaultOptions: { queries: { gcTime: 0, retry: false } },
      });
      const wrapper = ({ children }: { children: React.ReactNode }) =>
        React.createElement(
          QueryClientProvider,
          { client: queryClient },
          children
        );

      const { result, unmount } = renderHook(() => useTodoAi('42'), {
        wrapper,
      });

      await waitFor(() => expect(result.current.data).toEqual(mockState));
      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3000/api/todo/42/ai',
        { headers: { Authorization: 'my-token' } }
      );
      unmount();
      queryClient.clear();
    });

    it('does not fetch when there is no session token', () => {
      const queryClient = new QueryClient({
        defaultOptions: { queries: { gcTime: 0, retry: false } },
      });
      const wrapper = ({ children }: { children: React.ReactNode }) =>
        React.createElement(
          QueryClientProvider,
          { client: queryClient },
          children
        );

      const { unmount } = renderHook(() => useTodoAi('42'), { wrapper });

      expect(global.fetch).not.toHaveBeenCalled();
      unmount();
      queryClient.clear();
    });
  });

  it('updates the cached AI state after a successful mutation', async() => {
    (useAuth as jest.Mock).mockReturnValue({
      session: { access_token: 'my-token' },
    });
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue(mockState),
    });
    const queryClient = new QueryClient({
      defaultOptions: { mutations: { gcTime: 0, retry: false } },
    });
    const wrapper = ({ children }: { children: React.ReactNode }) =>
      React.createElement(
        QueryClientProvider,
        { client: queryClient },
        children
      );

    const { result, unmount } = renderHook(() => useAskTodoAi('42'), {
      wrapper,
    });

    await act(async() => {
      await result.current.mutateAsync({ preset: 'steps' });
    });

    expect(queryClient.getQueryData(['todoAi', '42'])).toEqual(mockState);
    unmount();
    queryClient.clear();
  });
});
