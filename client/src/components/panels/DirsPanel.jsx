import { useCallback, useEffect, useRef, useState } from 'react';
import { LuFolder, LuRefreshCw } from 'react-icons/lu';
import Panel from '../Panel.jsx';
import { fmtBytes } from '../../lib/format.js';

// Maiores pastas (top-level) do disco, da maior para a menor. Busca separada
// do SSE: a varredura e lenta e fica em cache na API por alguns minutos.
export default function DirsPanel({ className = '' }) {
  const [resp, setResp] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const timer = useRef(null);

  // A varredura roda em background na API (cache de 10 min); enquanto vier
  // scanning=true, repete a cada 5s ate concluir.
  const load = useCallback((refresh = false) => {
    setLoading(true);
    setError('');
    fetch(`/api/system/dirs${refresh ? '?refresh=1' : ''}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((data) => {
        setResp(data);
        if (data.scanning) timer.current = setTimeout(() => load(), 5000);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
    return () => clearTimeout(timer.current);
  }, [load]);

  const max = resp?.dirs?.[0]?.size || 0;

  return (
    <Panel icon={LuFolder} iconClass="text-muted" title="Maiores pastas" className={`flex min-h-[280px] flex-col lg:min-h-0 ${className}`}
      right={
        <span className="flex items-center gap-2">
          <span className="text-[12px] tracking-[0.18em] text-muted uppercase">{resp ? `em ${resp.root}` : 'em /'}</span>
          <button type="button" onClick={() => load(true)} disabled={loading} aria-label="Recalcular tamanhos das pastas"
            className="rounded-md border border-line bg-panel2 p-1.5 text-muted transition-colors hover:text-ink disabled:opacity-50">
            <LuRefreshCw size={12} aria-hidden className={loading ? 'animate-spin' : ''} />
          </button>
        </span>
      }>
      {resp?.dirs?.length ? (
        <div className="-mr-3 min-h-0 flex-1 overflow-auto pr-3">
          <ul className="space-y-2.5">
            {resp.dirs.map((d) => (
              <li key={d.path}>
                <div className="flex items-baseline gap-2 text-[13px]">
                  <span className="min-w-0 flex-1 truncate font-medium text-soft" title={d.path}>{d.path}</span>
                  <span className="shrink-0 tabular-nums text-soft">{fmtBytes(d.size)}</span>
                  <span className="w-12 shrink-0 text-right tabular-nums text-[12px] text-muted">
                    {resp.total ? `${((d.size / resp.total) * 100).toFixed(1)}%` : ''}
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded bg-panel2">
                  <div className="h-full rounded bg-ochre transition-all duration-500"
                    style={{ width: `${max ? Math.max(2, (d.size / max) * 100) : 0}%` }} />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[12px] text-muted">
            total varrido <span className="tabular-nums text-soft">{fmtBytes(resp.total)}</span>
            {' · '}atualizado <span className="tabular-nums text-soft">{new Date(resp.scannedAt).toLocaleTimeString()}</span>
            {resp.scanning ? ' · atualizando em segundo plano…' : ''}
          </p>
        </div>
      ) : (
        <p className="text-[13px] text-muted" role={error || resp?.error ? 'alert' : undefined}>
          {error || resp?.error
            ? `Erro ao varrer o disco: ${error || resp.error}`
            : 'Calculando o tamanho das pastas em segundo plano… a primeira varredura pode levar minutos; depois fica em cache por 10 min.'}
        </p>
      )}
    </Panel>
  );
}
