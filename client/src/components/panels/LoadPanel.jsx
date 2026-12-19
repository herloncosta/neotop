import { LuGauge, LuListOrdered } from 'react-icons/lu';
import Panel from '../Panel.jsx';
import { fmtUptime } from '../../lib/format.js';

export default function LoadPanel({ data }) {
  return (
    <Panel icon={LuGauge} iconClass="text-amber-300" title="Carga do sistema" className="lg:col-span-4"
      right={<span className="text-xs text-slate-400">loadavg</span>}>
      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-bold tabular-nums text-slate-50">{data.loadAvg[0].toFixed(2)}</span>
        <span className="text-xs text-slate-400">1m</span>
        <span className="text-slate-600">/</span>
        <span className="text-lg tabular-nums text-slate-300">{data.loadAvg[1].toFixed(2)}</span>
        <span className="text-xs text-slate-400">5m</span>
        <span className="text-slate-600">/</span>
        <span className="text-lg tabular-nums text-slate-300">{data.loadAvg[2].toFixed(2)}</span>
        <span className="text-xs text-slate-400">15m</span>
      </div>
      <div className="mt-3 border-t border-slate-800 pt-3">
        <p className="mb-2 flex items-center gap-2 text-[11px] tracking-[0.18em] text-slate-400 uppercase">
          <LuListOrdered className="text-emerald-300" size={13} aria-hidden /> Processos
          <span className="ml-auto text-sm font-bold tabular-nums text-slate-50 normal-case">{data.processCounts.all}</span>
        </p>
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="rounded-md bg-emerald-400/10 px-2 py-1 text-emerald-300">rodando {data.processCounts.running}</span>
          <span className="rounded-md bg-sky-400/10 px-2 py-1 text-sky-300">dormindo {data.processCounts.sleeping}</span>
          <span className="rounded-md bg-red-400/10 px-2 py-1 text-red-300">bloqueados {data.processCounts.blocked}</span>
        </div>
      </div>
      <p className="mt-3 text-[11px] text-slate-400">
        uptime <span className="tabular-nums text-slate-200">{fmtUptime(data.uptimeSec)}</span>
        <span className="text-slate-600"> · </span>refresh <span className="tabular-nums text-slate-200">1s</span>
      </p>
    </Panel>
  );
}
