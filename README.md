# neotop

Monitor do sistema em tempo real, no espírito de `top`/`htop`/`btop` — mas com uma
abordagem diferente: os dados são coletados por uma **API em Go** e expostos por
**streaming SSE** para uma **interface React** que atualiza a cada segundo, sem
polling no navegador.

![Stack](https://img.shields.io/badge/Go-1.24-00ADD8) ![Stack](https://img.shields.io/badge/React-19-61DAFB) ![Stack](https://img.shields.io/badge/Vite-7-646CFF) ![Stack](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4) ![Stream](https://img.shields.io/badge/protocol-SSE-34D399)

## Dashboard

<p align="center">
  <img src="docs/screenshot-dashboard.png" alt="Dashboard do neotop em execução: CPU por núcleo, memória, load average, top processos, maiores pastas, rede com gráfico de tráfego e ping/jitter, e armazenamento atualizando em tempo real" width="100%">
</p>

Captura real do sistema em execução (host Debian 13, dados via SSE a cada 1s —
inclusive o navegador headless que fez a captura no topo dos processos).

## Funcionalidades

- **CPU** total e por núcleo (percentual por delta entre amostras, estilo `top`), com gauge e sparkline
- **Memória** e swap (usado/livre/disponível/total), com medidor segmentado
- **Load average** (1/5/15 min), uptime e contagem de processos por estado
- **Discos**: capacidade e uso por ponto de montagem
- **Rede**: throughput ↓/↑ em tempo real (total e por interface, exceto loopback) com gráfico de histórico, volume desde o boot e ping/jitter (latência TCP) para Google, Cloudflare, Azure e AWS a cada 10s
- **Maiores pastas**: top-level de `/` por tamanho (blocos alocados), da maior para a menor — varredura em background com cache de 10 min, sem custo no SSE
- **Top processos** por CPU, com barras de carga e estado em tempo real
- Layout em **tela única** (sem scroll de página): tabelas e listas rolam internamente
- Atualização a cada **1 segundo** via Server-Sent Events, com reconexão automática

## Tecnologias

| Camada | Tecnologia | Observação |
|--------|-----------|------------|
| API | **Go 1.24** (somente stdlib) | `net/http`, SSE, leitura de `/proc` — nenhuma dependência externa |
| Front-end | **React 19** + **Vite 7** | SPA componentizada em `client/src/` |
| Estilização | **Tailwind CSS 4** (`@tailwindcss/vite`) | Utilities + tema dark quente customizado, fonte padrão do Ubuntu (system-ui) |
| Ícones | **react-icons** (`lu`) | Lucide via `react-icons/lu` |
| Dev local | **concurrently** | Sobe API e front juntos com um comando |
| Tempo real | **Server-Sent Events (SSE)** | Unidirecional servidor → navegador, reconexão nativa |

## Arquitetura

```mermaid
flowchart LR
    subgraph Host["Host Linux"]
        PROC["/proc<br/>(stat, meminfo, loadavg, uptime, net/dev, [pid]/stat...)"]
        API["API Go :3000<br/>(snapshot + SSE 1s)"]
        PROC --> API
    end
    WEB["Vite :8888<br/>(dev: proxy /api)"]
    NGINX["Servidor estático<br/>(produção)"]
    BROWSER["Navegador<br/>React + EventSource"]
    API -->|"GET /api/system/snapshot"| BROWSER
    API -->|"GET /api/system/stream (SSE)"| BROWSER
    WEB -->|"proxy /api → :3000"| API
    BROWSER --- WEB
    BROWSER --- NGINX
    NGINX -->|"proxy /api → :3000"| API
```

**Decisões de design**

- **SSE em vez de polling/WebSocket**: o fluxo é unidirecional; SSE é HTTP simples,
  atravessa proxies sem tratamento especial e reconecta sozinho. WebSocket seria
  complexidade sem benefício aqui.
- **Go com stdlib pura**: um único binário, arranque instantâneo e leitura direta de
  `/proc`. A contrapartida é ser **Linux-only** (ver limitações).
- **CPU% por delta**: o percentual é calculado entre duas amostras de `/proc/stat`
  (como `top`/`htop`), mantidas pelo `Sampler`; não é média desde o boot.
- **Payload enxuto**: cada snapshot tem ~2,4 KB (top 15 processos, sem cmdline), ou
  seja ~8,7 MB/h de transferência por cliente — e memória **limitada** no navegador
  (histórico fixo de 60 pontos) e no servidor (estado reconstruído a cada coleta).

### Estrutura do repositório

```
neotop/
├── api/                  # API Go
│   ├── go.mod
│   ├── main.go           # servidor HTTP, rotas e SSE
│   ├── system.go         # coleta de /proc (CPU, memória, discos, rede, processos)
│   ├── dirs.go           # maiores pastas de / (scan em background + cache)
│   ├── ping.go           # sondas de ping/jitter (Google, Cloudflare, Azure, AWS)
│   └── system_test.go    # testes dos parsers de /proc e das taxas de rede
├── client/               # Front-end React
│   ├── index.html
│   ├── vite.config.js    # porta 8888, --host via script, proxy /api
│   └── src/
│       ├── App.jsx               # composição da tela
│       ├── hooks/useSystemStream.js  # EventSource SSE + histórico
│       ├── lib/format.js         # fmtBytes, fmtUptime
│       └── components/           # Header, Gauge, LedBar, Sparkline, painéis
├── docs/
│   └── screenshot-dashboard.png  # captura da tela para este README
├── package.json          # scripts raiz (dev/build/test)
└── README.md
```

## API

Base: `http://localhost:3000` (em dev, acessível também via proxy do Vite em `:8888/api`).

| Rota | Descrição |
|------|-----------|
| `GET /api/health` | `{"ok": true}` |
| `GET /api/system/snapshot` | Snapshot JSON único (ver exemplo abaixo) |
| `GET /api/system/stream` | **SSE**: um novo snapshot a cada 1s (`data: {...}\n\n`) |
| `GET /api/system/dirs` | Maiores pastas de `/` (cache 10 min; `?refresh=1` força nova varredura em background, `?root=` aceita `/`, `$HOME` ou o diretório da API) |

Exemplo de snapshot (resumido):

```json
{
  "ts": 1797718434111,
  "host": { "hostname": "darkside", "os": "Debian GNU/Linux 13 (trixie) 6.12...", "arch": "amd64" },
  "cpu": { "brand": "Intel Core i3-2120", "cores": 4, "load": 13.6, "perCore": [10.1, 20.0] },
  "mem": { "total": 16777216000, "used": 2264924416, "free": 0, "available": 0, "swapTotal": 0, "swapUsed": 0, "pct": 13.5 },
  "loadAvg": [0.42, 0.35, 0.28],
  "uptimeSec": 86400,
  "disks": [{ "mount": "/", "fs": "/dev/sda1", "type": "ext4", "size": 236223201280, "used": 90194313216, "available": 0, "pct": 40.0 }],
  "network": { "rxBps": 12000, "txBps": 34000, "rxBytes": 2692759665, "txBytes": 190944550, "interfaces": [{ "name": "enp3s0", "rxBps": 12000, "txBps": 34000, "rxBytes": 2692759665, "txBytes": 190944550 }], "ping": [{ "name": "Google", "target": "dns.google:443", "pingMs": 42.5, "jitterMs": 3.1, "ok": true }] },
  "processes": [{ "pid": 1234, "ppid": 1, "name": "sshd", "state": "sleeping", "cpu": 0.5, "mem": 0.2 }],
  "processCounts": { "all": 180, "running": 2, "sleeping": 170, "blocked": 0 }
}
```

## Como executar

### Pré-requisitos

| Ferramenta | Versão mínima | Para quê |
|-----------|--------------|----------|
| Go | 1.24+ | Backend (`api/`) |
| Node.js | 20.19+ ou 22.12+ | Front-end/dev tooling |

**Debian/Ubuntu:**

```bash
sudo apt-get update && sudo apt-get install -y golang-go nodejs npm
```

> **Plataformas:** a API lê `/proc` e usa `syscall.Statfs` — funciona **somente em
> Linux**. No Windows/macOS, rode a API em Linux (VM) ou no **WSL2** (Ubuntu);
> o front-end roda em qualquer sistema, desde que a API esteja acessível.

### 1) Desenvolvimento local (recomendado)

```bash
git clone https://github.com/herloncosta/neotop.git
cd neotop

npm install                    # raiz: concurrently
npm --prefix client install    # React/Vite/Tailwind/react-icons

npm run dev                    # API Go :3000 + Vite :8888
```

Abra **http://localhost:8888/**. O Vite escuta em todas as interfaces
(`vite --host`) e faz proxy de `/api` para a API em `:3000`.

### 2) Produção

```bash
npm run build                  # gera api/neotop-api (Go) e client/dist/ (front)

PORT=3000 ./api/neotop-api     # backend (binário único)
```

O binário Go serve **somente a API**. Sirva o `client/dist/` com qualquer servidor
estático configurando **proxy de `/api` → `:3000`** com buffering desligado (para o
SSE fluir). Exemplo mínimo com nginx:

```nginx
server {
    listen 8888;
    root /caminho/para/neotop/client/dist;

    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_buffering off;              # essencial para o SSE
        proxy_set_header Connection "";
    }
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

### 3) Acesso pela rede local (LAN)

O dev server já escuta externamente (`--host`). Se a máquina tiver firewall ativo
(ex.: UFW no Debian/Ubuntu), libere a porta apenas para a sua LAN:

```bash
sudo ufw allow proto tcp from 192.168.1.0/24 to any port 8888 comment 'neotop vite LAN'
sudo ufw status | grep 8888
```

Depois acesse `http://<IP-da-máquina-na-LAN>:8888/` a partir de outro dispositivo.

### Variáveis de ambiente

| Variável | Onde | Padrão | Descrição |
|----------|------|--------|-----------|
| `PORT` | API Go | `3000` | Porta HTTP da API |

A porta do front em dev é fixa em `8888` (`client/vite.config.js` → `server.port`);
para alterar, edite ali e ajuste o `proxy` de `/api` se mudar a porta da API.

### Testes e build

```bash
npm test                          # testes Go (parsers de /proc, ranking de processos)
go vet ./...                      # na pasta api/ (análise estática)
npm --prefix client run build     # build de produção do front
npm run build                     # build completo (API + front)
```

## Segurança e limitações

- **Sem autenticação**: a API e o dashboard não têm login. Exponha apenas em
  rede confiável (LAN/VPN) — nunca diretamente na internet. A regra de firewall
  por sub-rede (acima) existe por esse motivo.
- **Linux-only**: a coleta depende de `/proc` e `Statfs`. Em sistemas com `hidepid`
  no `/proc`, usuários sem root veem menos processos.
- **Escala**: cada cliente SSE dispara uma coleta completa (serializada por um
  mutex). Para muitos clientes simultâneos, o próximo passo natural é um produtor
  único com broadcast — hoje o uso alvo é LAN/pessoal.
- **Disco**: monta apenas filesystems “reais” (ignora `tmpfs`, `overlay` fora da
  raiz, loops de snap etc.).

## Licença

Sem licença definida no momento — uso pessoal/educacional. Todos os direitos
reservados ao autor até que um arquivo `LICENSE` seja adicionado.
