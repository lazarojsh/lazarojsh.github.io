-- AvaliaTrabalho — tabelas do aviso por e-mail para empresa avaliada.
-- Rodar uma vez no SQL Editor do Supabase (projeto avalia-trabalho).
-- Idempotente: pode rodar de novo sem erro e sem apagar dados.
-- Sem políticas para anon: só a Edge Function (service_role) acessa.

create table if not exists public.avisos_empresa (
  cnpj text not null,
  dia date not null,
  avaliacao_id text,
  email_mascarado text,
  enviado_em timestamptz not null default now(),
  primary key (cnpj, dia)
);

create table if not exists public.avisos_optout (
  cnpj text primary key,
  criado_em timestamptz not null default now()
);

alter table public.avisos_empresa enable row level security;
alter table public.avisos_optout enable row level security;
