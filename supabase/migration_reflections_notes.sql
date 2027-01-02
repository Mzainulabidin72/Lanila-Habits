-- Optional, backward-compatible reflection notes.
-- Run once in Supabase SQL Editor.
alter table public.lh_reflections
  add column if not exists notes text not null default '';

alter table public.lh_reflections
  drop constraint if exists lh_reflections_notes_length;

alter table public.lh_reflections
  add constraint lh_reflections_notes_length check(char_length(notes)<=2000);
