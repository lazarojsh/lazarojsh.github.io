# 📷 VIGIA — Monitor das Minhas Câmeras no Wi-Fi

Conectou no seu Wi-Fi, vê suas câmeras. O VIGIA tem duas partes:

1. **Monitor web** — https://lazarojsh.github.io/vigia/
   Cadastre suas câmeras pelo endereço de vídeo (foto instantânea ou MJPEG)
   e assista todas ao vivo em grade, com tela cheia, no celular ou computador.

2. **Descobridor em Python** — `descobrir_cameras.py`
   Rodando no computador conectado no seu Wi-Fi, ele pergunta à rede pelo
   protocolo oficial **ONVIF** (WS-Discovery) quais câmeras estão presentes
   e mostra IP, nome e endereços RTSP de cada uma.

```bash
python3 descobrir_cameras.py
```

## Como assistir

- **No monitor web:** endereço de foto/MJPEG da sua câmera, ex.:
  `http://192.168.1.50/snapshot.jpg`, `http://192.168.1.50:8080/video`
- **No VLC:** endereço RTSP com **seu usuário e sua senha**, ex.:
  - Intelbras/Dahua: `rtsp://usuario:senha@IP:554/onvif1`
  - Hikvision: `rtsp://usuario:senha@IP:554/Streaming/Channels/101`
  - Dahua: `rtsp://usuario:senha@IP:554/cam/realmonitor?channel=1&subtype=0`

## Limites honestos

- O navegador não consegue varrer a rede local nem abrir RTSP direto;
  por isso a descoberta é feita pelo programa em Python e o monitor web
  usa foto/MJPEG.
- Página em HTTPS + câmera em HTTP local pode ser bloqueado pelo navegador
  (conteúdo misto). Nesse caso, abra o `index.html` localmente.
- Câmera sem ONVIF ativado não responde à descoberta; ative o ONVIF nas
  configurações dela ou pegue o IP no aplicativo do fabricante/roteador.

## Uso responsável

O VIGIA é para câmeras **suas** ou que você tem autorização para assistir.
Ele não quebra senhas, não testa senhas padrão e não invade rede de ninguém:
a descoberta usa apenas o anúncio voluntário do protocolo ONVIF, e assistir
exige as credenciais da sua própria câmera. Acessar câmera alheia sem
autorização é crime (Lei 12.737/2012 e LGPD).
