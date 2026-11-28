-- Payday Voice Cache-Aside Schema (ADR 0006)
-- Stores pre-synthesized and dynamically cached ElevenLabs voice narrations
-- in English (en) and Tagalog (tl) for sub-500ms fallback playback.

insert into storage.buckets (id, name, public)
values ('voice-cache', 'voice-cache', true)
on conflict (id) do nothing;

create table if not exists public.voice_narrations (
  cache_key text primary key,
  locale text not null check (locale in ('en', 'tl')),
  amount_raw bigint not null,
  transcript text not null,
  audio_url text not null,
  voice_id text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.voice_narrations enable row level security;

create policy "Public read access to cached voice narrations"
  on public.voice_narrations
  for select
  using (true);
