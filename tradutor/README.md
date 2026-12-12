# 🔮 Lazarus Private — Chat Tradutor Anônimo

Converse com qualquer pessoa, em qualquer idioma, **sem revelar quem você é**.

Você digita no seu idioma. A outra pessoa recebe a mensagem **traduzida no idioma dela**.
Ela responde no idioma dela, e você recebe traduzido no seu. Simultâneo, nos dois sentidos.

## Como usar

1. Abra a página e toque em **"Criar conversa e convidar"**.
2. Mande o **link de convite** (ou mostre o **QR Code**) para a pessoa.
3. Cada um escolhe o **próprio idioma** e conversa. Simples assim.

Quem entra pelo link não precisa de cadastro, nome, foto nem número de telefone.
Cada participante recebe um **apelido anônimo sorteado** (ex.: "Raposa Azul 27"),
que muda a cada conversa.

## Recursos

- 🌍 **Tradução automática simultânea** em mais de 30 idiomas, nos dois sentidos
- 🎭 **Anonimato total**: sem conta, sem nome real, sem foto, sem telefone
- 🔗 **Convite por link, código de 6 letras ou QR Code**
- 👥 **Conversa em grupo**: quem tiver o link, entra — cada um no seu idioma
- 🔊 **Ouvir a tradução** em voz alta, tocando no alto-falante da mensagem
- 🎤 **Falar em vez de digitar** (reconhecimento de voz do aparelho)
- ⚡ **Frases rápidas** ("Olá!", "Obrigado(a)!", "Não entendi…") já traduzidas
- 👀 **Presença e "está digitando…"** em tempo real
- 📱 **Versão mobile** em tela cheia, estilo aplicativo de mensagens
- 🕳️ **Sem histórico**: as mensagens não são armazenadas em servidor nenhum;
  fechou a página, a conversa desaparece

## Como funciona por dentro

É um programa de **uma página só** (`index.html`), sem servidor próprio:

- **Mensagens**: trafegam por um broker MQTT público via WebSocket
  (EMQX, com HiveMQ de reserva). A "sala" é um tópico com código aleatório —
  só quem tem o link/código entra nela.
- **Tradução**: acontece **no aparelho de quem recebe**, usando serviços
  gratuitos de tradução (Google Translate, com MyMemory de reserva).
  A mensagem viaja no idioma original e é traduzida ao chegar.
- **Identidade**: apelido, emoji e cor são sorteados no aparelho e vivem
  só na memória da página. Nada é salvo.

## Limitações honestas

- Quem tiver o link da conversa consegue entrar — compartilhe só com quem
  você quer conversar. Não envie dados pessoais, senhas ou documentos.
- As mensagens passam por um broker público e **não têm criptografia de
  ponta a ponta**. Para conversa casual entre desconhecidos, tudo bem;
  para segredos, não.
- Todos precisam estar **online ao mesmo tempo**: sem servidor de histórico,
  quem entra depois não vê as mensagens anteriores.
- A tradução gratuita pode ter limite de uso em conversas muito longas.

## Publicação

Publicado via GitHub Pages em:
**https://lazarojsh.github.io/tradutor/**

## Conversas salvas

Contatos e histórico ficam salvos **neste aparelho** (localStorage):
depois da primeira conversa, basta tocar nela na tela inicial para
continuar, sem convidar de novo. A identidade anônima também é
persistente, para o contato reconhecer você. A tela inicial mostra
quem está online e mensagens não lidas enquanto a Lazarus Private está aberta.
Apagar uma conversa apaga o histórico dela. Para trocar mensagens
novas, os dois precisam estar com a Lazarus Private aberta ao mesmo tempo —
não há servidor guardando mensagens offline.


## Login sigiloso (conta sem e-mail e sem telefone)

A Lazarus Private agora abre com uma tela de login:

- **Criar conta:** apelido opcional + frase-senha. O aparelho gera um par
  de chaves Ed25519 (ou ECDSA P-256); o ID da conta é o SHA-256 da chave
  pública. Sem e-mail, sem número de telefone, sem nome real.
- **Criptografia:** a frase-senha vira chave por PBKDF2 (310 mil
  iterações) e cifra a chave privada com AES-GCM 256. Conversas salvas e
  histórico são cifrados com chave derivada da chave privada.
- **Conhecimento zero:** não há servidor com dados do usuário; nem o
  desenvolvedor tem acesso. O que fica no aparelho é só texto cifrado.
- **Chave de recuperação** mostrada uma vez na criação; recupera a conta
  e as conversas cifradas com uma nova frase-senha.
- **Trancar:** botão 🔒 na tela inicial volta para o login.
- Conversas salvas antigas (em texto puro) são importadas e cifradas na
  criação da primeira conta, e o texto puro é apagado.
- Limite: perder frase-senha e chave de recuperação = conta perdida.
  A conta vive neste aparelho/navegador.

## Notificações

- Botão **🔔 Ativar notificações** na tela inicial pede a permissão do
  navegador. Cada pessoa ativa no próprio aparelho.
- Quando a outra pessoa manda mensagem: **notificação do sistema**
  (via service worker `sw.js`, tocar abre a conversa certa), **som**,
  **vibração** e **contador de não lidas no título da aba**.
- Funciona com a Lazarus Private aberta, mesmo em segundo plano/minimizada,
  e nas conversas salvas da tela inicial.
- Limite honesto: sem servidor próprio não há push com o navegador
  totalmente fechado; a página precisa estar aberta (pode ficar em
  segundo plano).

## Praça Lazarus Private (encontrar usuários)

- Lista de quem está online agora na plataforma (só apelido, emoji, cor
  e idioma — anonimato total). Toque numa pessoa para convidar; ela
  recebe o convite com som e notificação e aceita ou recusa.
- **🎲 Conversa aleatória:** fila de estranhos; quem está procurando é
  pareado automaticamente com outra pessoa procurando.
- Liberdade total: sem filtro de conteúdo. Quem não quer aparecer toca
  em "ficar invisível" e some da praça (continua podendo convidar).
- Presença via tópicos MQTT `ponte/v1/praca/presenca`,
  `ponte/v1/convites/{id}` e `ponte/v1/fila`.

## SEO

Página otimizada para buscas como "chat anônimo", "conversar com
estranhos", "bate-papo grátis sem cadastro", "chat aleatório",
"conversar com pessoas de outros países" e "tradutor de conversas em
tempo real": título e descrição com os termos, Open Graph, Twitter
Card, dados estruturados (WebApplication + FAQPage), conteúdo visível
com os termos, canonical, sitemap com prioridade máxima e robots.txt
liberando todos os rastreadores.
