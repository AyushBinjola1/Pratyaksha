
ALTER TABLE public.sessions 
  ADD COLUMN IF NOT EXISTS scaffold_date_from text,
  ADD COLUMN IF NOT EXISTS scaffold_date_to text,
  ADD COLUMN IF NOT EXISTS scaffold_place text,
  ADD COLUMN IF NOT EXISTS scaffold_actor_count integer DEFAULT 0;

ALTER TABLE public.fragments
  ADD COLUMN IF NOT EXISTS temporal_anchor text;
