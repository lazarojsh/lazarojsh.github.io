# Aviso por e-mail para empresa avaliada — instalação (passos no painel)

Estado em 16/12/2026: **ativado e testado em dry_run** (Edge Function
`avisar-empresa` + webhook `avisar-empresa-nova-avaliacao` ativos no
Supabase; nenhum e-mail real enviado ainda no teste). Pergunta do FAQ
publicada no site. Nenhuma chave secreta vai no site nem neste
repositório: as chaves ficam nos "secrets" da Edge Function.

Como funciona depois de ativado: avaliação nova com CNPJ é gravada →
Database Webhook chama a Edge Function `avisar-empresa` → ela busca o
e-mail cadastrado no CNPJ (BrasilAPI, reserva CNPJ.ws), confere opt-out e
o limite de 1 aviso por CNPJ por dia, e envia pelo Brevo um e-mail neutro
convidando a empresa a ver e responder publicamente. Nunca diz quem
avaliou. Sem CNPJ ou sem e-mail cadastrado, nada acontece. Falha no aviso
nunca bloqueia a avaliação.

## Passo a passo (com Lázaro assumindo o navegador nos logins)

1. **Brevo — criar chave de API** (diferente da chave SMTP já usada no
   login): brevo.com → entrar com a conta do AvaliaTrabalho → menu da conta
   → SMTP & API → aba API Keys → Generate a new API key → nome
   `avaliatrabalho-aviso-empresa`. Copiar a chave (começa com `xkeysib-`).
   Não colar a chave no chat; ela vai direto no passo 3.

2. **Supabase — criar as tabelas**: supabase.com → projeto
   `avalia-trabalho` → SQL Editor → colar o conteúdo de
   `supabase/aviso-empresa.sql` → Run. (Idempotente; cria
   `avisos_empresa` e `avisos_optout`, sem acesso público.)

3. **Supabase — criar a Edge Function**: projeto → Edge Functions →
   Deploy a new function → nome `avisar-empresa` → colar o conteúdo de
   `supabase/functions/avisar-empresa/index.ts` → Deploy.
   - Em "Function secrets" (Edge Functions → Secrets, ou na própria
     função), cadastrar:
     - `BREVO_API_KEY` = a chave criada no passo 1;
     - `WEBHOOK_SECRET` = uma senha longa inventada na hora (ex.: 40
       caracteres aleatórios). Guardar para o passo 4; não vai no chat.
   - Desligar "Verify JWT" da função (ela já confere o
     `WEBHOOK_SECRET`; o link de opt-out do e-mail precisa abrir sem
     login).

4. **Supabase — criar o Database Webhook**: projeto → Database →
   Webhooks → Create a new webhook:
   - Name: `avisar-empresa-nova-avaliacao`
   - Table: `avaliacoes` — Events: só **Insert**
   - Type: HTTP Request — Method: POST
   - URL: `https://cbkymlocvvehpuhykftr.supabase.co/functions/v1/avisar-empresa`
   - HTTP Headers: adicionar `x-aviso-secret` com o mesmo valor do
     `WEBHOOK_SECRET` do passo 3.

5. **Teste sem incomodar terceiros**: publicar uma avaliação de teste com
   o CNPJ de uma empresa cujo e-mail cadastrado seja de caixa que o
   próprio Lázaro controla — ou, antes do passo 4, cadastrar o secret
   `AVISO_DRY_RUN=1`, chamar a função uma vez pelo painel (Edge Functions
   → avisar-empresa → Test) com um payload de exemplo e conferir a
   resposta `dry_run` com o e-mail mascarado; depois apagar o secret
   `AVISO_DRY_RUN`. Não testar enviando para empresa de verdade.
   Payload de exemplo para o Test (header `x-aviso-secret` com o valor
   cadastrado):
   `{"type":"INSERT","table":"avaliacoes","record":{"dados":{"id":"av_teste","empresa":"Empresa Exemplo","cidade":"Ipatinga - MG","cnpj":"00000000000191","nota":4}}}`

6. **Depois de ativado e testado** (feito em 16/12/2026, teste dry_run ok):
   pergunta "A empresa fica sabendo que foi avaliada?" publicada no FAQ
   do site e este arquivo/README atualizados como ativado.

Texto do FAQ (publicado em 16/12/2026):
"A empresa fica sabendo que foi avaliada? — Se a avaliação tiver o CNPJ da
empresa, enviamos um aviso para o e-mail cadastrado naquele CNPJ na
Receita Federal, convidando a empresa a ver e responder publicamente — no
máximo um aviso por dia para cada empresa, e a empresa pode pedir para
não receber mais. O aviso nunca diz quem avaliou: quem escolhe anônimo
continua anônimo."

## Limites conhecidos

- O e-mail cadastrado no CNPJ muitas vezes é o do contador; o aviso pode
  parar na contabilidade (o próprio e-mail explica a origem do aviso).
- CNPJ.ws público: limite baixo (cerca de 3 consultas/min); BrasilAPI é
  consultada primeiro. Se as duas falharem, nenhum aviso sai daquela
  avaliação.
- Brevo gratuito: 300 e-mails/dia somando tudo (confirmações de cadastro,
  códigos de empresa e estes avisos).
- O limite de 1 aviso/dia é por CNPJ; avaliações sem CNPJ não geram aviso.
