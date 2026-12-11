# 🔮 Musteria — Chat Tradutor Anônimo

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
quem está online e mensagens não lidas enquanto a Musteria está aberta.
Apagar uma conversa apaga o histórico dela. Para trocar mensagens
novas, os dois precisam estar com a Musteria aberta ao mesmo tempo —
não há servidor guardando mensagens offline.
