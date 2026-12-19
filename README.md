# newtop

Monitor do sistema em tempo real — API **Go** (`api/`, stdlib + leitura de `/proc`) +
front **React/Vite + Tailwind + react-icons** (`client/`), inspirado em `top`/`htop`/`btop`,
mas com os dados servidos por API.

## Ambiente

```bash
# Debian/Ubuntu
sudo apt-get update && sudo apt-get install -y golang-go   # Go 1.24+
node -v && npm -v                                          # Node 18+
```

## Como rodar

```bash
npm install                    # raiz (concurrently)
npm --prefix client install    # React/Vite/Tailwind

npm run dev                    # API Go :3000 + web :8888 juntos
npm run build                  # binário Go (api/newtop-api) + build do front
npm test                       # testes da API Go (parsers de /proc)
```

Em dev, abra http://localhost:8888 — o Vite faz proxy de `/api` para a API Go (:3000).

## API

| Rota | Descrição |
|------|-----------|
| `GET /api/health` | `{"ok":true}` |
| `GET /api/system/snapshot` | JSON único: CPU (total/por core), memória/swap, load average, uptime, discos, top 20 processos por CPU |
| `GET /api/system/stream` | SSE — envia um novo snapshot a cada 1s |

Leitura de `/proc` (`stat`, `meminfo`, `loadavg`, `uptime`, `[pid]/stat`, `statm`, `cmdline`,
`mounts`) em `api/system.go`; CPU% é delta entre amostras (estilo top/htop), com estado
em `Sampler`. Linux-only por usar `/proc`/`syscall.Statfs`.
O front (`client/src/App.jsx`) consome o stream com `EventSource` e mantém histórico
para os sparklines; ícones via `react-icons/lu`, layout via Tailwind.
