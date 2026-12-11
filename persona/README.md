# 🎭 PERSONA — Rede Social dos Personagens

Rede social avançada e responsiva (web + mobile) onde a **identidade é
privada**: ninguém sabe quem você é. Cada perfil escolhe um **personagem**
— anime, super-heróis, novelas, games, filmes, séries e lendas — e cada
personagem é **único**: nunca se repete.

**No ar:** https://lazarojsh.github.io/persona/

## Recursos

- 🎭 **Personagem único** entre 144 opções em 6 categorias; personagem em
  uso fica bloqueado para os demais.
- 📝🎬🎤 **Publicar texto, foto, vídeo e áudio** (inclusive gravar áudio
  pelo microfone).
- ❤️💬↗️🔁 **Curtir, comentar, compartilhar e republicar.**
- 📱💻 **Responsiva:** barra inferior no celular, três colunas no computador.
- 🔎 Busca de personagens e postagens, tendências, perfil do personagem.
- 📝 **Cadastro só com username + telefone.** Nada de nome real, e-mail ou foto sua.

## Criptografia e privacidade

- Telefone **nunca** é guardado em texto puro: só o **hash SHA-256** com sal.
- Dados cifrados em repouso com **AES-GCM 256**, chave derivada por
  **PBKDF2 (210 mil iterações)**.
- **Rotação de chave:** o cofre é recifrado com sal e IV novos a cada minuto,
  e o painel mostra as operações reais de cifra acontecendo.

Sobre "milhões de camadas de criptografia por segundo": isso é um mito.
Cifrar milhões de vezes por segundo não aumenta a segurança — só trava o
aparelho. O que protege de verdade é algoritmo forte (AES-256), chave bem
derivada (PBKDF2), hash no lugar do dado sensível e rotação de chave.
É isso que está implementado, de verdade, sem encenação.

## Limitações honestas (GitHub Pages)

GitHub Pages é hospedagem estática, sem servidor nem banco de dados. Por isso:

- As contas e postagens vivem **cifradas neste aparelho** (navegador).
  Outro aparelho não vê sua conta nem suas postagens.
- A unicidade do personagem vale dentro do registro deste aparelho.
- Não há verificação por SMS do telefone (isso exige servidor e custo).
- Vídeo até ~3,5 MB, pelo limite do cofre local cifrado.

Para virar rede global de verdade, o próximo passo seria um backend
(ex.: Supabase/Firebase) com o mesmo visual e as mesmas regras — aí contas,
personagens únicos e feed passam a valer para todo mundo, em qualquer aparelho.

## Liberdade de expressão

A plataforma não tem filtro de conteúdo nas publicações e comentários,
como pedido. Quem opera uma rede pública, porém, continua respondendo
perante a lei pelo que mantém no ar — liberdade de expressão e
responsabilidade legal andam juntas.
