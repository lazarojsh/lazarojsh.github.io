#!/usr/bin/env python3
"""
VIGIA — Descobridor das MINHAS câmeras no Wi-Fi

Conectado na SUA rede, pergunta pelo protocolo oficial ONVIF
(WS-Discovery) quais câmeras estão presentes. Só responde quem se
anuncia voluntariamente. Não quebra senhas, não testa senhas padrão,
não invade rede de ninguém.

Uso:
    python3 descobrir_cameras.py

Depois de descobrir o IP da sua câmera, assista com seu usuário e
sua senha, por exemplo no VLC, usando o endereço RTSP dela:
    Intelbras/Dahua : rtsp://usuario:senha@IP:554/onvif1
    Hikvision       : rtsp://usuario:senha@IP:554/Streaming/Channels/101
    Dahua           : rtsp://usuario:senha@IP:554/cam/realmonitor?channel=1&subtype=0

Ou cadastre o endereço de foto/MJPEG no monitor web do VIGIA.
"""
import re
import socket
import sys
import uuid

MULTICAST = ("239.255.255.250", 3702)

PROBE = """<?xml version="1.0" encoding="UTF-8"?>
<e:Envelope xmlns:e="http://www.w3.org/2003/05/soap-envelope"
            xmlns:w="http://schemas.xmlsoap.org/ws/2004/08/addressing"
            xmlns:d="http://schemas.xmlsoap.org/ws/2005/04/discovery"
            xmlns:dn="http://www.onvif.org/ver10/network/wsdl">
  <e:Header>
    <w:MessageID>uuid:{uuid}</w:MessageID>
    <w:To e:mustUnderstand="true">urn:schemas-xmlsoap-org:ws:2005:04:discovery</w:To>
    <w:Action e:mustUnderstand="true">http://schemas.xmlsoap.org/ws/2005/04/discovery/Probe</w:Action>
  </e:Header>
  <e:Body>
    <d:Probe><d:Types>dn:NetworkVideoTransmitter</d:Types></d:Probe>
  </e:Body>
</e:Envelope>"""


def descobrir(tempo_espera=4):
    """Envia o Probe ONVIF e coleta quem responder na rede local."""
    mensagem = PROBE.format(uuid=uuid.uuid4()).encode("utf-8")
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM, socket.IPPROTO_UDP)
    sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    sock.settimeout(tempo_espera)
    encontrados = {}
    try:
        try:
            sock.sendto(mensagem, MULTICAST)
        except OSError as erro:
            print(f"Não foi possível enviar a pergunta à rede: {erro}")
            print("Isso acontece quando o programa roda fora da rede local")
            print("(por exemplo, num servidor na nuvem) ou quando o sistema")
            print("bloqueia multicast. Rode num computador conectado no")
            print("MESMO Wi-Fi das suas câmeras.")
            return []
        while True:
            try:
                dados, endereco = sock.recvfrom(65535)
            except socket.timeout:
                break
            texto = dados.decode("utf-8", errors="ignore")
            ip = endereco[0]
            xaddrs = re.findall(r"<[^>]*XAddrs[^>]*>([^<]+)</", texto)
            escopos = re.findall(r"<[^>]*Scopes[^>]*>([^<]+)</", texto)
            nome = ""
            for escopo in escopos:
                m = re.search(r"onvif://www\.onvif\.org/name/([^\s]+)", escopo)
                if m:
                    nome = m.group(1).replace("%20", " ")
            encontrados[ip] = {
                "ip": ip,
                "nome": nome,
                "servicos": xaddrs[0].split() if xaddrs else [],
            }
    finally:
        sock.close()
    return list(encontrados.values())


def main():
    print("🔎 Procurando câmeras ONVIF na sua rede Wi-Fi...")
    print("   (só respondem câmeras que se anunciam pelo protocolo oficial)\n")
    cameras = descobrir()
    if not cameras:
        print("Nenhuma câmera ONVIF respondeu nesta rede.")
        print("Confira: você está no mesmo Wi-Fi das câmeras? O ONVIF está")
        print("ativado nas configurações da câmera? Algumas marcas chamam")
        print("isso de 'ONVIF' ou 'acesso de terceiros' no aplicativo.")
        return 1
    print(f"📷 {len(cameras)} câmera(s) encontrada(s) na sua rede:\n")
    for cam in cameras:
        titulo = cam["nome"] or "Câmera ONVIF"
        print(f"  • {titulo}")
        print(f"    IP: {cam['ip']}")
        for servico in cam["servicos"]:
            print(f"    Serviço ONVIF: {servico}")
        print(f"    RTSP (com SEU usuário e SUA senha):")
        print(f"      rtsp://usuario:senha@{cam['ip']}:554/onvif1")
        print(f"      rtsp://usuario:senha@{cam['ip']}:554/Streaming/Channels/101")
        print()
    print("Abra o endereço RTSP no VLC ou cadastre a câmera no monitor")
    print("web do VIGIA: https://lazarojsh.github.io/vigia/")
    return 0


if __name__ == "__main__":
    sys.exit(main())
