import { LuGauge, LuListOrdered } from 'react-icons/lu';
import Panel from '../Panel.jsx';
import { fmtUptime } from '../../lib/format.js';

export default function LoadPanel({ data }) {
  return (
    <Panel icon={LuGauge} iconClass="text-muted" title="Carga do sistema" className="lg:col-span-4"
      right={<span className="text-[13px] text-muted">loadavg</span>}>
      <div className="flex items-baseline gap-2">
        <span className="text-[32px] font-bold tabular-nums text-ink">{data.loadAvg[0].toFixed(2)}</span>
        <span className="text-[13px] text-muted">1m</span>
        <span className="text-muted">/</span>
        <span className="text-[19px] tabular-nums text-soft">{data.loadAvg[1].toFixed(2)}</span>
        <span className="text-[13px] text-muted">5m</span>
        <span className="text-muted">/</span>
        <span className="text-[19px] tabular-nums text-soft">{data.loadAvg[2].toFixed(2)}</span>
        <span className="text-[13px] text-muted">15m</span>
      </div>
      <div className="mt-3 border-t border-line pt-3">
        <p className="mb-2 flex items-center gap-2 text-[12px] tracking-[0.18em] text-muted uppercase">
          <LuListOrdered className="text-muted" size={13} aria-hidden /> Processos
          <span className="ml-auto text-[15px] font-bold tabular-nums text-ink normal-case">{data.processCounts.all}</span>
        </p>
        <div className="flex flex-wrap gap-1.5 text-[12px]">
          <span className="rounded-md bg-olive/10 px-2 py-1 text-olive">rodando {data.processCounts.running}</span>
          <span className="rounded-md bg-faint/10 px-2 py-1 text-muted">dormindo {data.processCounts.sleeping}</span>
          <span className="rounded-md bg-danger/10 px-2 py-1 text-dangerink">bloqueados {data.processCounts.blocked}</span>
        </div>
      </div>
      <p className="mt-3 text-[12px] text-muted">
        uptime <span className="tabular-nums text-soft">{fmtUptime(data.uptimeSec)}</span>
        <span className="text-muted"> · </span>refresh <span className="tabular-nums text-soft">1s</span>
      </p>
    </Panel>
  );
}
