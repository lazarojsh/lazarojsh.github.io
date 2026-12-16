-- AvaliaTrabalho — ROLLBACK do endurecimento RLS.
-- Só rodar se a fase 2 quebrar algo no site: volta às políticas permissivas
-- antigas (anon select/insert/update/delete nas tabelas principais).
-- As funções/RPCs da fase 1 podem ficar; o código novo funciona nos dois
-- estados. Não apaga dados.

drop trigger if exists trg_validar_empresa_verificada on public.empresas_verificadas;

do $$
declare p record;
begin
  for p in
    select policyname, tablename from pg_policies
    where schemaname = 'public'
      and tablename in ('contas','avaliacoes','respostas','denuncias',
                        'empresas_verificadas','mensagens')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

do $$
declare t text;
begin
  foreach t in array array['contas','avaliacoes','respostas','denuncias',
                           'empresas_verificadas','mensagens']
  loop
    execute format('create policy %I on public.%I for select to anon, authenticated using (true)', t || '_sel', t);
    execute format('create policy %I on public.%I for insert to anon, authenticated with check (true)', t || '_ins', t);
    execute format('create policy %I on public.%I for update to anon, authenticated using (true) with check (true)', t || '_upd', t);
    execute format('create policy %I on public.%I for delete to anon, authenticated using (true)', t || '_del', t);
  end loop;
end $$;
-- avisos_empresa / avisos_optout / segredos_cron continuam sem política
-- (já era assim antes; só service_role/SQL Editor).
