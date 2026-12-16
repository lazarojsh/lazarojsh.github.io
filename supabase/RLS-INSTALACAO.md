# Endurecimento RLS do AvaliaTrabalho — desenho e instalação

Aprovado em 16/12/2026. Objetivo: leitura pública só do público, escrita só
de quem é dono, denúncias/mensagens/contas fechadas — sem quebrar cadastro,
login, avaliar, responder como empresa verificada, denunciar, chat, Área do
responsável, aviso por e-mail nem contas antigas pré-verificação.

## O que o site lê/escreve hoje (antes do endurecimento)

Tudo ia com a publishable key como `Authorization` (papel anon), mesmo
logado. O código novo (publicado junto) envia o JWT do usuário logado
quando existe, então o banco passa a saber quem é quem.

| Tabela | Site lê | Site escreve | Papel necessário |
|---|---|---|---|
| avaliacoes | lista pública | criar avaliação | leitura pública; criar logado ou conta antiga |
| respostas | lista pública | empresa verificada responde/edita | leitura pública; escrever só dona verificada |
| empresas_verificadas | não lê | grava após código no e-mail do CNPJ | gravar logado + prova no banco |
| contas | pacote da própria conta (antes do login) | salvar perfil | só via RPC mirado no hash |
| denuncias | Área do responsável | denunciar, pedir verificação manual | criar qualquer um; ler só responsável |
| mensagens | chat do dono + Área do responsável | chat logado, resposta do responsável | dono lê a sua; responsável lê todas |
| avisos_empresa/optout | não | Edge Function (service_role) | já fechado, sem política |

## Desenho final por tabela (fase 2)

- **avaliacoes**: select público; insert anon+logado com forma válida
  (nota 1–5, positivos/negativos ≥ 5, id confere) — insert anon continua
  porque conta antiga sem Auth precisa avaliar; update/delete **só
  responsável** (ninguém edita/apaga avaliação alheia; moderação futura).
- **respostas**: select público; insert/update só logado cuja conta é dona
  de empresa verificada daquele CNPJ (`empresa_verificada_da_conta`);
  delete só responsável. O site não reescreve mais a avaliação ao responder.
- **empresas_verificadas**: select só responsável (o site nunca lê);
  insert/update logado como conta dona ou caixa da empresa **e** trigger
  exige que o e-mail da empresa seja conta Auth confirmada — forjar
  verificação sem controlar a caixa do CNPJ deixa de funcionar.
- **contas**: nenhuma leitura/escrita direta (só responsável). Acesso pela
  RPC `buscar_conta(hash)` (um pacote por vez, sem despejo em massa) e
  `salvar_conta(hash, pacote)` (logado só salva a própria; sem login só
  cria conta nova ou atualiza pacote antigo criptografado v2→v2).
  O site também parou de publicar o pacote da conta no MQTT público
  (mensagens retidas antigas nos brokers expiram sozinhas).
- **denuncias**: insert qualquer um (tipos conhecidos; resposta do chat só
  responsável); select/update/delete só responsável.
- **mensagens**: select dono (hash do e-mail do JWT) ou responsável;
  insert logado como si mesmo (anon só conta antiga, forma válida);
  resposta só responsável; update/delete só responsável.
- **avisos_empresa / avisos_optout / segredos_cron**: sem política, como já
  estavam. Edge Function usa service_role e não é afetada.
- **Responsável** no banco = hash SHA-256 do e-mail logado igual ao hash
  público que já está no código do site (`eh_responsavel()`). Nenhum e-mail
  pessoal neste repo.

## Cron da manhã (mensagens-avaliatrabalho)

Hoje ele lê `mensagens`/`denuncias` com a publishable key — isso fecha na
fase 2. Alternativa pronta na fase 1: RPC `relatorio_manha(segredo)`
devolve mensagens não lidas + denúncias recentes, só com o segredo do cron
(no banco fica só o hash). Ordem obrigatória: criar o segredo e atualizar
o cron **antes** da fase 2, senão o aviso da manhã quebra.

## Ordem de instalação (com Lázaro no painel)

1. **Código novo já publicado** (JWT nas chamadas, RPCs com fallback,
   sem MQTT de conta). Funciona antes e depois do SQL.
2. Supabase → SQL Editor → rodar `supabase/rls-fase1-funcoes.sql`.
3. Criar o segredo do cron: Lázaro inventa uma senha longa aleatória e
   roda no SQL Editor (trocando o texto entre aspas; o segredo em si não
   vai para o chat nem para o repo — só para as instruções privadas do cron):

   ```sql
   insert into public.segredos_cron (nome, hash)
   values ('relatorio_manha',
           encode(extensions.digest('SENHA-LONGA-INVENTADA-NA-HORA', 'sha256'), 'hex'))
   on conflict (nome) do update set hash = excluded.hash;
   ```

4. Atualizar o cron `mensagens-avaliatrabalho` para chamar
   `POST /rest/v1/rpc/relatorio_manha` com `{"p_segredo": "..."}` (segredo
   só nas instruções privadas do cron) e testar uma execução manual.
5. Supabase → SQL Editor → rodar `supabase/rls-fase2-politicas.sql`.
6. Rodar o plano de teste abaixo. Se algo quebrar: rodar
   `supabase/rls-rollback.sql` (volta ao estado anterior, sem apagar dados)
   e investigar com calma.

## Plano de teste pós-SQL

Deslogado: página carrega empresas/avaliações/respostas; buscar funciona;
Denunciar registra; tentar ler `mensagens`/`denuncias`/`contas` pela API
com a publishable key retorna vazio/erro; apagar/editar avaliação pela API
falha.
Logado (conta comum): avaliar empresa nova publica; chat envia e mostra a
própria conversa; Área do responsável diz "Área restrita"; responder como
empresa sem verificar é bloqueado na tela e no banco.
Empresa: verificar pelo código no e-mail do CNPJ, responder à avaliação do
próprio CNPJ (publica com selo), editar a resposta; tentar responder a
outro CNPJ falha.
Responsável (conta dele): Área do responsável abre, denúncias e mensagens
aparecem, marcar como vista/lida funciona, responder chat funciona.
Conta antiga (sem confirmar e-mail): entrar com e-mail/senha antigos,
avaliar, chat envia. (Ler a própria conversa do chat exige confirmar o
e-mail — ver limites.)
Aviso por e-mail: avaliação nova com CNPJ continua gerando o aviso
(webhook/service_role não passa por RLS).
Cron: execução manual do `mensagens-avaliatrabalho` sem erro; com mensagem
nova de teste, avisa uma vez só.

## Limites honestos — o que continua aberto

- **Avaliação falsa/spam**: insert em `avaliacoes` continua anon (conta
  antiga). Forma é validada, mas quem tem a publishable key ainda cria
  avaliação pela API sem conta. Fechar isso exige aposentar conta antiga
  sem Auth (forçar confirmação de e-mail para avaliar).
- **Conta antiga no chat**: envia mensagem, mas não lê a conversa nem
  recebe resposta visível até confirmar o e-mail (sem JWT o banco não sabe
  quem é). O caminho de confirmação já existe na tela de entrada.
- **Chat legado em `denuncias`**: mensagens antigas gravadas na tabela
  denuncias (fallback) só o responsável lê agora; conversa nova vai para
  `mensagens` e funciona normal.
- **`buscar_conta` mirado**: quem sabe o e-mail de alguém busca o pacote
  daquela conta (perfil v3 é nome/e-mail/avaliadas; pacote antigo é
  criptografado). Despejo em massa fechou; busca individual é o preço do
  login de conta antiga e do cadastro.
- **Sobrescrita de pacote antigo**: sem login, pacote v2 pode ser trocado
  por outro v2 (lixo) por quem sabe o e-mail — trava a conta antiga até
  confirmar e-mail. Não vaza senha nem perfil.
- **MQTT**: avaliações continuam públicas nos brokers (é o desenho);
  pacotes de conta retidos de antes podem persistir um tempo nos brokers.
- Endereço do site ainda carrega o username do GitHub; domínio próprio é
  outro passo, já conversado.
