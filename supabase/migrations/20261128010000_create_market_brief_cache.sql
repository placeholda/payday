-- Payday Multimodal Portfolio Brief Cache-Aside Schema (ADR 0006 & ADR 0013)
-- Stores structured Firecrawl-scraped financial citations in Supabase Postgres
-- for sub-500ms portfolio loading without blocking on live web scraping.

create table if not exists public.market_brief_citations (
  id text primary key,
  prompt_id text not null check (prompt_id in ('portfolio-move', 'inflation-savings', 'fed-rate-impact')),
  headline text not null,
  domain text not null,
  url text not null,
  published_at timestamptz not null default now(),
  summary text not null default '',
  markdown_excerpt text not null default '',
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

insert into public.market_brief_citations (id, prompt_id, headline, domain, url, published_at, summary, asset_tag)
values
  (
    'fc-spy-daily',
    'portfolio-move',
    'S&P 500 edges higher as tech earnings and steady labor data lift US equities',
    'reuters.com',
    'https://www.reuters.com/markets/us/',
    '2026-11-28T13:30:00Z',
    'Large-cap US equities posted modest gains, supporting broad index exposure like mSPY.',
    'mSPY'
  ),
  (
    'fc-tbill-daily',
    'portfolio-move',
    'Short-term US Treasury bill yields hold steady around 4.5% annualized',
    'home.treasury.gov',
    'https://home.treasury.gov/resource-center/data-chart-center/interest-rates',
    '2026-11-28T12:00:00Z',
    '3-month Treasury bills continue providing low-volatility dollar yield backing Protected Savings (mTBILL).',
    'mTBILL'
  ),
  (
    'fc-ph-inflation',
    'inflation-savings',
    'Philippine CPI and regional inflation trends keep focus on real purchasing power',
    'bsp.gov.ph',
    'https://www.bsp.gov.ph/SitePages/PriceStability/PriceStability.aspx',
    '2026-11-28T08:00:00Z',
    'Keeping emergency savings in yield-bearing USD short-term treasuries cushions peso inflation erosion.',
    'mTBILL'
  ),
  (
    'fc-fed-fomc',
    'fed-rate-impact',
    'Federal Reserve policy outlook signals gradual rate path, anchoring front-end yields',
    'federalreserve.gov',
    'https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm',
    '2026-11-28T14:00:00Z',
    'Higher-for-longer front-end rates directly sustain yields on short-term T-bill savings (mTBILL).',
    'mTBILL'
  )
on conflict (id) do nothing;
