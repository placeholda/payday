-- Payday Multimodal Portfolio Brief Cache-Aside Schema (ADR 0006 & ADR 0013)
-- Stores structured Firecrawl-scraped financial citations in Supabase Postgres
-- populated by live Firecrawl scrapes (no static dummy seed rows).

create table if not exists public.market_brief_citations (
  id text primary key,
  prompt_id text not null check (prompt_id in ('portfolio-move', 'inflation-savings', 'fed-rate-impact')),
  headline text not null,
  domain text not null,
  url text not null,
  published_at timestamptz not null default now(),
  summary text not null default '',
  asset_tag text not null default 'Macro' check (asset_tag in ('mTBILL', 'mSPY', 'Macro')),
  scraped_at timestamptz not null default now()
);

create index if not exists idx_market_brief_citations_prompt_published
  on public.market_brief_citations (prompt_id, published_at desc);

alter table public.market_brief_citations enable row level security;

create policy "Public read access to cached market brief citations"
  on public.market_brief_citations
  for select
  using (true);
