# 🗝️ SIGILO — Login sem e-mail e sem telefone

Sistema de login que **não depende de e-mail nem de número de telefone**,
com criptografia de **conhecimento zero**: nem o desenvolvedor tem acesso
aos dados do usuário.

**No ar:** https://lazarojsh.github.io/sigilo/

## Como funciona

- **Identidade = chave.** Ao criar a conta, o aparelho gera um par de chaves
  **Ed25519** (ou ECDSA P-256). O ID da conta é o SHA-256 da chave pública.
  Nada liga a conta à pessoa: sem e-mail, sem telefone, sem nome real.
- **Frase-senha.** A chave privada e os dados são cifrados com
  **AES-GCM 256**, com chave derivada da frase-senha por **PBKDF2
  (310 mil iterações)**.
- **Conhecimento zero.** Não há servidor com dados do usuário. O que fica
  guardado é só texto cifrado, ilegível sem a frase-senha. A página mostra
  exatamente o que um invasor — ou o desenvolvedor — enxerga: ruído.
- **Chave de recuperação.** Mostrada uma única vez na criação, para guardar
  fora do aparelho. É a única forma de recuperar a conta.
- **Prova sem senha.** O usuário prova quem é assinando um desafio com a
  chave privada, sem revelar segredo nenhum.
- **Backup cifrado** exportável, ilegível sem a frase-senha.

## Limites honestos

- Sem servidor, a conta vive **neste aparelho/navegador**. O backup cifrado
  permite levar o cofre para outro aparelho, mas não há sincronização.
- Perdeu a frase-senha **e** a chave de recuperação = conta perdida para
  sempre. Não existe recuperação por e-mail — é exatamente essa a proteção.
- A força da proteção depende da frase-senha: frase longa e única vence
  qualquer truque de símbolo.
- Para usar este login dentro de outro programa (Mysteria, PERSONA),
  o próximo passo é embutir o mesmo cofre lá: a identidade passa a ser a
  chave, e o desenvolvedor continua sem acesso aos dados.
