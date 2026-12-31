-- AI help on a task (issue #65). Safe to re-run.

CREATE TABLE IF NOT EXISTS public.todo_ai_notes (
  todo_id    bigint PRIMARY KEY REFERENCES public.todos (id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  preset     text CHECK (preset IN ('steps', 'solutions', 'tips')),
  prompt     text CHECK (char_length(prompt) <= 300),
  answer     text NOT NULL,
  model      text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Composite unique index so the upsert in saveNote enforces ownership at the DB level.
CREATE UNIQUE INDEX IF NOT EXISTS todo_ai_notes_todo_user_idx
  ON public.todo_ai_notes (todo_id, user_id);

CREATE TABLE IF NOT EXISTS public.ai_usage (
  user_id    uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  usage_date date NOT NULL,
  count      integer NOT NULL CHECK (count >= 0),
  PRIMARY KEY (user_id, usage_date)
);

-- No policies on purpose: only the server's direct connection uses these tables.
ALTER TABLE public.todo_ai_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;

-- Security fix: this table was reachable through Supabase's public API.
ALTER TABLE public.todo_metadata ENABLE ROW LEVEL SECURITY;
