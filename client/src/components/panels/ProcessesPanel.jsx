import { LuListOrdered } from 'react-icons/lu';
import Panel from '../Panel.jsx';

const stateDot = (s) =>
  s === 'running' ? 'bg-emerald-400' : s === 'sleeping' ? 'bg-sky-400' : s === 'blocked' ? 'bg-red-400' : 'bg-slate-500';

export default function ProcessesPanel({ data }) {
  return (
    <Panel icon={LuListOrdered} iconClass="text-emerald-300" title="Top processos"
      className="flex min-h-[280px] flex-col lg:min-h-0 lg:flex-1"
      right={<span className="text-[11px] tracking-[0.18em] text-slate-400 uppercase">por CPU</span>}>
      <div className="-mx-3 min-h-0 flex-1 overflow-auto px-3">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-700/60 text-left text-[10px] tracking-[0.2em] text-slate-400 uppercase">
              <th className="sticky top-0 bg-slate-900 px-2 py-1.5 font-semibold">PID</th>
              <th className="sticky top-0 bg-slate-900 px-2 py-1.5 font-semibold">Processo</th>
              <th className="sticky top-0 bg-slate-900 w-44 px-2 py-1.5 font-semibold">CPU</th>
              <th className="sticky top-0 bg-slate-900 px-2 py-1.5 text-right font-semibold">MEM%</th>
              <th className="sticky top-0 bg-slate-900 px-2 py-1.5 font-semibold">Estado</th>
            </tr>
          </thead>
          <tbody>
            {data.processes.map((p) => (
              <tr key={p.pid} className="border-b border-slate-800/70 transition-colors last:border-0 hover:bg-sky-400/[0.04]">
                <td className="px-2 py-1 tabular-nums text-slate-400">{p.pid}</td>
                <td className="max-w-[280px] truncate px-2 py-1 font-medium text-slate-200" title={p.command}>{p.name}</td>
                <td className="px-2 py-1">
                  <span className="flex items-center gap-2">
                    <span className="h-1.5 w-16 shrink-0 overflow-hidden rounded bg-slate-800">
                      <span
                        className={`block h-full rounded transition-all duration-500 ${p.cpu > 80 ? 'bg-red-400' : p.cpu > 30 ? 'bg-amber-400' : 'bg-emerald-400'}`}
                        style={{ width: `${Math.min(100, p.cpu)}%` }}
                      />
                    </span>
                    <span className="tabular-nums text-slate-200">{p.cpu.toFixed(1)}%</span>
                  </span>
                </td>
                <td className="px-2 py-1 text-right tabular-nums text-slate-300">{p.mem.toFixed(1)}</td>
                <td className="px-2 py-1">
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                    <span className={`h-1.5 w-1.5 rounded-full ${stateDot(p.state)}`} />
                    {p.state}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
