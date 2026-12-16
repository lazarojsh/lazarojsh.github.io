-- AvaliaTrabalho — endurecimento RLS, FASE 1: funções auxiliares e RPCs.
-- Rodar no SQL Editor do Supabase (projeto avalia-trabalho) ANTES da fase 2.
-- Idempotente. Não muda nenhuma política ainda: o site continua funcionando
-- igual depois desta fase. Sem segredos e sem e-mail pessoal neste arquivo
-- (o responsável é reconhecido pelo hash SHA-256 do e-mail, o mesmo hash
-- público que já está no código do site).

create extension if not exists pgcrypto with schema extensions;

-- E-mail do usuário logado (JWT), ou null se anon.
create or replace function public.email_jwt()
returns text language sql stable as $$
  select nullif(lower(coalesce(auth.jwt() ->> 'email', '')), '')
$$;

-- Hash SHA-256 (hex) do e-mail logado — mesmo formato de contas.email_hash
-- e de mensagens.contato->>'conta_hash'.
create or replace function public.hash_email_jwt()
returns text language sql stable as $$
  select case when public.email_jwt() is null then null
    else encode(extensions.digest(public.email_jwt(), 'sha256'), 'hex') end
$$;

-- Responsável pelo site: só a conta cujo hash é este (hash público do site).
create or replace function public.eh_responsavel()
returns boolean language sql stable as $$
  select coalesce(public.hash_email_jwt() =
    '616c4b174ca6373f818c7c05d5968f6062e38e666801ee8d4837b0e7028a6583', false)
$$;

-- Buscar o pacote de UMA conta pelo hash (login/cadastro antes do Auth).
-- Fecha a leitura em massa da tabela contas: sem o hash exato, nada volta.
-- Quem sabe o e-mail consegue o hash e o pacote daquela conta — pacote
-- antigo é criptografado com a senha; perfil novo (v3) é nome/e-mail/
-- avaliadas. É o mínimo para conta antiga e cadastro funcionarem.
create or replace function public.buscar_conta(p_hash text)
returns jsonb language sql security definer set search_path = public as $$
  select pacote from public.contas where email_hash = p_hash
$$;

-- Salvar o pacote da conta com regra de dono:
--  * logado (JWT): só salva a própria conta (hash = hash do e-mail do JWT);
--  * sem login: só cria conta nova, ou atualiza pacote antigo criptografado
--    (v2 -> v2, conta pré-verificação). Nunca sobrescreve perfil v3 sem login.
create or replace function public.salvar_conta(p_hash text, p_pacote jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  existente jsonb;
begin
  if p_hash is null or p_pacote is null then return false; end if;
  if public.email_jwt() is not null then
    if p_hash <> public.hash_email_jwt() then return false; end if;
    insert into public.contas (email_hash, pacote) values (p_hash, p_pacote)
      on conflict (email_hash) do update set pacote = excluded.pacote;
    return true;
  end if;
  select pacote into existente from public.contas where email_hash = p_hash;
  if existente is null then
    insert into public.contas (email_hash, pacote) values (p_hash, p_pacote);
    return true;
  end if;
  if coalesce(existente ->> 'v', '') = '2' and coalesce(p_pacote ->> 'v', '') = '2' then
    update public.contas set pacote = p_pacote where email_hash = p_hash;
    return true;
  end if;
  return false;
end $$;

-- Conferência da manhã (cron): mensagens não lidas + denúncias recentes,
-- só com o segredo do cron. O segredo em si NÃO vai neste arquivo: guarde
-- só o hash dele (passo manual no painel, ver RLS-INSTALACAO.md).
create table if not exists public.segredos_cron (
  nome text primary key,
  hash text not null
);
alter table public.segredos_cron enable row level security;
-- Sem políticas: ninguém lê/escreve via API; só SQL Editor e esta função.

create or replace function public.relatorio_manha(p_segredo text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  hash_guardado text;
begin
  select hash into hash_guardado from public.segredos_cron
    where nome = 'relatorio_manha';
  if hash_guardado is null or p_segredo is null or
     encode(extensions.digest(p_segredo, 'sha256'), 'hex') <> hash_guardado then
    return jsonb_build_object('ok', false, 'erro', 'nao_autorizado');
  end if;
  return jsonb_build_object(
    'ok', true,
    'mensagens', coalesce((
      select jsonb_agg(to_jsonb(m) order by m.criado_em)
      from public.mensagens m where m.lida = false), '[]'::jsonb),
    'denuncias', coalesce((
      select jsonb_agg(jsonb_build_object('id', d.id, 'dados', d.dados)
                        order by d.id desc)
      from (select * from public.denuncias order by id desc limit 500) d),
      '[]'::jsonb));
end $$;

-- A conta logada é dona de empresa verificada deste CNPJ? (security definer
-- porque a política de respostas consulta empresas_verificadas, cuja leitura
-- direta é só do responsável.)
create or replace function public.empresa_verificada_da_conta(p_cnpj text)
returns boolean language sql security definer set search_path = public stable as $$
  select exists (
    select 1 from public.empresas_verificadas ev
    where ev.cnpj = p_cnpj
      and lower(coalesce(ev.dados ->> 'conta', '')) = public.email_jwt())
$$;

revoke all on function public.buscar_conta(text) from public;
revoke all on function public.salvar_conta(text, jsonb) from public;
revoke all on function public.relatorio_manha(text) from public;
grant execute on function public.buscar_conta(text) to anon, authenticated;
grant execute on function public.salvar_conta(text, jsonb) to anon, authenticated;
grant execute on function public.relatorio_manha(text) to anon, authenticated;
