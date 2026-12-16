-- AvaliaTrabalho — endurecimento RLS, FASE 2: políticas por tabela.
-- Rodar no SQL Editor DEPOIS da fase 1, do código novo publicado e do cron
-- da manhã já usando relatorio_manha (ver RLS-INSTALACAO.md).
-- Idempotente: apaga as políticas atuais das tabelas abaixo e recria as
-- novas. Reversível com rls-rollback.sql. Sem segredos/e-mail pessoal.

-- ---------- validação de empresa verificada (anti-forja) ----------
-- Só aceita registro se o e-mail da empresa (dados.email_empresa, o e-mail
-- cadastrado no CNPJ) for uma conta Auth confirmada — ou seja, alguém
-- provou controle daquela caixa pelo código/link — e quem grava é a conta
-- dona (dados.conta) ou a própria caixa da empresa.
create or replace function public.validar_empresa_verificada()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  email_empresa text := nullif(lower(coalesce(new.dados ->> 'email_empresa', '')), '');
  conta text := nullif(lower(coalesce(new.dados ->> 'conta', '')), '');
begin
  if public.eh_responsavel() then return new; end if;
  if email_empresa is null then
    raise exception 'empresa verificada sem email_empresa';
  end if;
  if public.email_jwt() is null or
     (public.email_jwt() <> conta and public.email_jwt() <> email_empresa) then
    raise exception 'quem grava nao e a conta dona nem a caixa da empresa';
  end if;
  if not exists (select 1 from auth.users u
                 where lower(u.email) = email_empresa
                   and u.email_confirmed_at is not null) then
    raise exception 'e-mail da empresa nao confirmado no Auth';
  end if;
  return new;
end $$;

drop trigger if exists trg_validar_empresa_verificada on public.empresas_verificadas;
create trigger trg_validar_empresa_verificada
  before insert or update on public.empresas_verificadas
  for each row execute function public.validar_empresa_verificada();

-- ---------- apagar políticas atuais das tabelas do site ----------
do $$
declare p record;
begin
  for p in
    select policyname, tablename from pg_policies
    where schemaname = 'public'
      and tablename in ('contas','avaliacoes','respostas','denuncias',
                        'empresas_verificadas','mensagens',
                        'avisos_empresa','avisos_optout','segredos_cron')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

alter table public.contas enable row level security;
alter table public.avaliacoes enable row level security;
alter table public.respostas enable row level security;
alter table public.denuncias enable row level security;
alter table public.empresas_verificadas enable row level security;
alter table public.mensagens enable row level security;
alter table public.avisos_empresa enable row level security;
alter table public.avisos_optout enable row level security;
alter table public.segredos_cron enable row level security;
-- avisos_empresa / avisos_optout / segredos_cron: nenhuma política.
-- Só service_role (Edge Function) e SQL Editor acessam.

-- ---------- contas: só via RPC buscar_conta/salvar_conta ----------
create policy contas_responsavel on public.contas
  for all to authenticated
  using (public.eh_responsavel()) with check (public.eh_responsavel());

-- ---------- avaliacoes: leitura pública, criar com forma válida ----------
-- Insert anon continua (conta antiga sem Auth avalia); ninguém edita/apaga
-- avaliação alheia — update/delete só do responsável (moderação).
create policy avaliacoes_leitura on public.avaliacoes
  for select to anon, authenticated using (true);
create policy avaliacoes_criar on public.avaliacoes
  for insert to anon, authenticated with check (
    id = dados ->> 'id'
    and coalesce((dados ->> 'nota')::int, 0) between 1 and 5
    and length(coalesce(dados ->> 'empresa', '')) >= 2
    and length(coalesce(dados ->> 'positivos', '')) >= 5
    and length(coalesce(dados ->> 'negativos', '')) >= 5
  );
create policy avaliacoes_moderar on public.avaliacoes
  for update to authenticated
  using (public.eh_responsavel()) with check (public.eh_responsavel());
create policy avaliacoes_apagar on public.avaliacoes
  for delete to authenticated using (public.eh_responsavel());

-- ---------- respostas: leitura pública, escrever só empresa verificada ----------
create policy respostas_leitura on public.respostas
  for select to anon, authenticated using (true);
create policy respostas_criar on public.respostas
  for insert to authenticated with check (
    public.eh_responsavel() or public.empresa_verificada_da_conta(dados ->> 'cnpj')
  );
create policy respostas_editar on public.respostas
  for update to authenticated
  using (
    public.eh_responsavel() or public.empresa_verificada_da_conta(dados ->> 'cnpj'))
  with check (
    public.eh_responsavel() or public.empresa_verificada_da_conta(dados ->> 'cnpj')
  );
create policy respostas_apagar on public.respostas
  for delete to authenticated using (public.eh_responsavel());

-- ---------- empresas_verificadas: site não lê; gravar com trigger ----------
create policy empresas_leitura on public.empresas_verificadas
  for select to authenticated using (public.eh_responsavel());
create policy empresas_criar on public.empresas_verificadas
  for insert to authenticated with check (
    public.eh_responsavel()
    or lower(coalesce(dados ->> 'conta', '')) = public.email_jwt()
    or lower(coalesce(dados ->> 'email_empresa', '')) = public.email_jwt()
  );
create policy empresas_editar on public.empresas_verificadas
  for update to authenticated
  using (
    public.eh_responsavel()
    or lower(coalesce(dados ->> 'conta', '')) = public.email_jwt()
    or lower(coalesce(dados ->> 'email_empresa', '')) = public.email_jwt())
  with check (
    public.eh_responsavel()
    or lower(coalesce(dados ->> 'conta', '')) = public.email_jwt()
    or lower(coalesce(dados ->> 'email_empresa', '')) = public.email_jwt()
  );
create policy empresas_apagar on public.empresas_verificadas
  for delete to authenticated using (public.eh_responsavel());

-- ---------- denuncias: qualquer um denuncia, só responsável lê ----------
create policy denuncias_criar on public.denuncias
  for insert to anon, authenticated with check (
    coalesce(dados ->> 'tipo', '') in
      ('denuncia_avaliacao','verificacao_empresa_manual',
       'contato_chat','contato_resposta')
    and (coalesce(dados ->> 'tipo', '') <> 'contato_resposta'
         or public.eh_responsavel())
  );
create policy denuncias_leitura on public.denuncias
  for select to authenticated using (public.eh_responsavel());
create policy denuncias_editar on public.denuncias
  for update to authenticated
  using (public.eh_responsavel()) with check (public.eh_responsavel());
create policy denuncias_apagar on public.denuncias
  for delete to authenticated using (public.eh_responsavel());

-- ---------- mensagens (chat): dono lê a sua, responsável lê todas ----------
create policy mensagens_leitura on public.mensagens
  for select to authenticated using (
    public.eh_responsavel()
    or contato ->> 'conta_hash' = public.hash_email_jwt()
  );
create policy mensagens_criar on public.mensagens
  for insert to anon, authenticated with check (
    -- resposta do AvaliaTrabalho só do responsável
    (coalesce((contato ->> 'resposta')::boolean, false) = false
     or public.eh_responsavel())
    -- logado só envia como si mesmo; anon = conta antiga sem Auth
    and (public.email_jwt() is null
         or public.eh_responsavel()
         or contato ->> 'conta_hash' = public.hash_email_jwt())
    and length(coalesce(texto, '')) between 1 and 1000
  );
create policy mensagens_editar on public.mensagens
  for update to authenticated
  using (public.eh_responsavel()) with check (public.eh_responsavel());
create policy mensagens_apagar on public.mensagens
  for delete to authenticated using (public.eh_responsavel());
