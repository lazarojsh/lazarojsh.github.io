# AvaliaTrabalho

Site gratuito onde funcionários e ex-funcionários avaliam empresas de forma pública ou anônima: função, tempo de empresa, salário opcional em faixa, pontos positivos e negativos, nota em estrelas e recomendação. A empresa pode responder publicamente.

Privacidade total de quem mantém o site: nenhum nome pessoal, contato apenas genérico dentro do próprio site. Transparência, sem escolher lado: empresa não paga para melhorar nota nem esconder avaliação; avaliação só sai do ar se quebrar regra pública, com aviso no lugar; anonimato nunca é revelado à empresa; limite de 1 avaliação por ano por empresa por conta.

Limite honesto: sem servidor próprio, contas (criptografadas com a senha, AES-GCM/PBKDF2) e avaliações ficam em rede pública de mensagens (MQTT retained) e podem expirar até a pessoa entrar de novo. Vínculo é declarado pela pessoa nesta versão; verificação por e-mail corporativo é etapa futura.

Site: https://lazarojsh.github.io/avalia-trabalho/
