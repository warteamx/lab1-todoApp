import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../providers/authProvider';
import { API_CONFIG } from '../constants/api';
import { getApiErrorMessage } from './todo.api';

export type AiPreset = 'steps' | 'solutions' | 'tips';

export type TodoAiState = {
  note: {
    preset: AiPreset | null;
    prompt: string | null;
    answer: string;
    updated_at: string;
  } | null;
  remaining: number;
  limit: number;
};

type AskTodoAiDto = { preset?: AiPreset; prompt?: string };

const getUrl = (todoId: string) =>
  `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.TODO}/${todoId}/ai`;

export async function fetchTodoAi(
  todoId: string,
  token?: string
): Promise<TodoAiState> {
  const res = await fetch(getUrl(todoId), {
    headers: token ? { Authorization: `${token}` } : {},
  });
  if (!res.ok) {
    throw new Error(await getApiErrorMessage(res, 'Failed to load AI help'));
  }
  return res.json();
}

export async function askTodoAi(
  todoId: string,
  data: AskTodoAiDto,
  token?: string
): Promise<TodoAiState> {
  const res = await fetch(getUrl(todoId), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `${token}` } : {}),
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    throw new Error(await getApiErrorMessage(res, 'AI request failed'));
  }
  return res.json();
}

export function useTodoAi(todoId: string) {
  const { session } = useAuth();
  const token = session?.access_token;
  return useQuery({
    queryKey: ['todoAi', todoId],
    queryFn: () => fetchTodoAi(todoId, token),
    enabled: !!token,
  });
}

export function useAskTodoAi(todoId: string) {
  const { session } = useAuth();
  const token = session?.access_token;
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: AskTodoAiDto) => askTodoAi(todoId, data, token),
    onSuccess: state => {
      queryClient.setQueryData(['todoAi', todoId], state);
      queryClient.invalidateQueries({ queryKey: ['todos'] });
    },
  });
}
