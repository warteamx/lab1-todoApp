import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { AiHelp } from '../AiHelp';
import { ThemeProvider } from '@/providers/themeProvider';
import { useTodoAi, useAskTodoAi } from '@/api/todoAi.api';

jest.mock('@/api/todoAi.api', () => ({
  useTodoAi: jest.fn(),
  useAskTodoAi: jest.fn(),
}));

const mutate = jest.fn();

const renderAiHelp = (remaining: number, answer?: string) => {
  (useTodoAi as jest.Mock).mockReturnValue({
    data: {
      note: answer ? { answer } : null,
      remaining,
      limit: 10,
    },
    error: null,
  });
  return render(
    <ThemeProvider>
      <AiHelp todoId="5" />
    </ThemeProvider>
  );
};

describe('AiHelp', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useAskTodoAi as jest.Mock).mockReturnValue({
      mutate,
      isPending: false,
      error: null,
    });
  });

  it('shows the saved answer without opening the panel', () => {
    renderAiHelp(9, '1. Pack boxes');

    expect(screen.getByText('1. Pack boxes')).toBeTruthy();
    expect(screen.queryByText('Ask AI')).toBeNull();
  });

  it('sends the chosen preset and trimmed question', () => {
    renderAiHelp(9);
    fireEvent.press(screen.getByText('✨AI'));

    fireEvent.press(screen.getByText('Ask AI'));
    expect(mutate).not.toHaveBeenCalled();

    fireEvent.press(screen.getByText('Break into steps'));
    fireEvent.changeText(
      screen.getByPlaceholderText('E.g. I only have one weekend'),
      '  quickly  '
    );
    fireEvent.press(screen.getByText('Ask AI'));

    expect(mutate).toHaveBeenCalledWith({ preset: 'steps', prompt: 'quickly' });
  });

  it('shows the unsaved-edits warning when hasUnsavedEdits is true', () => {
    (useTodoAi as jest.Mock).mockReturnValue({
      data: { note: null, remaining: 9, limit: 10 },
      error: null,
    });
    render(
      <ThemeProvider>
        <AiHelp todoId="5" hasUnsavedEdits />
      </ThemeProvider>
    );
    fireEvent.press(screen.getByText('✨AI'));
    expect(
      screen.getByText(
        'AI uses the saved task. Save your changes first to include them.'
      )
    ).toBeTruthy();
  });

  it('displays an error message when the AI request fails', () => {
    (useTodoAi as jest.Mock).mockReturnValue({
      data: { note: null, remaining: 9, limit: 10 },
      error: null,
    });
    (useAskTodoAi as jest.Mock).mockReturnValue({
      mutate,
      isPending: false,
      error: new Error('Something went wrong'),
    });
    render(
      <ThemeProvider>
        <AiHelp todoId="5" />
      </ThemeProvider>
    );
    fireEvent.press(screen.getByText('✨AI'));
    expect(screen.getByText('Something went wrong')).toBeTruthy();
  });

  it('blocks requests once the daily limit is reached', () => {
    renderAiHelp(0);
    fireEvent.press(screen.getByText('✨AI'));
    fireEvent.press(screen.getByText('Tips'));
    fireEvent.press(screen.getByText('Ask AI'));

    expect(mutate).not.toHaveBeenCalled();
    expect(
      screen.getByText('Daily AI limit reached. Try again tomorrow.')
    ).toBeTruthy();
  });
});
