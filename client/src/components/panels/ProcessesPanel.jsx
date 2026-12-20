import { LuListOrdered } from 'react-icons/lu';
import Panel from '../Panel.jsx';

const stateDot = (s) =>
  s === 'running' ? 'bg-olive' : s === 'sleeping' ? 'bg-faint' : s === 'blocked' ? 'bg-danger' : 'bg-faint';

export default function ProcessesPanel({ data, className = '' }) {
  return (
    <Panel icon={LuListOrdered} iconClass="text-muted" title="Top processos"
      className={`flex min-h-[280px] flex-col lg:min-h-0 ${className}`}
      right={<span className="text-[12px] tracking-[0.18em] text-muted uppercase">por CPU</span>}>
      <div className="-mx-3 min-h-0 flex-1 overflow-auto px-3">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-line/60 text-left text-[11px] tracking-[0.2em] text-muted uppercase">
              <th className="sticky top-0 bg-panel px-2 py-1.5 font-semibold">PID</th>
              <th className="sticky top-0 bg-panel px-2 py-1.5 font-semibold">Processo</th>
              <th className="sticky top-0 bg-panel w-44 px-2 py-1.5 font-semibold">CPU</th>
              <th className="sticky top-0 bg-panel px-2 py-1.5 text-right font-semibold">MEM%</th>
              <th className="sticky top-0 bg-panel px-2 py-1.5 font-semibold">Estado</th>
            </tr>
          </thead>
          <tbody>
            {data.processes.map((p) => (
              <tr key={p.pid} className="border-b border-line/70 transition-colors last:border-0 hover:bg-panel2">
                <td className="px-2 py-1 tabular-nums text-muted">{p.pid}</td>
                <td className="max-w-[280px] truncate px-2 py-1 font-medium text-soft">{p.name}</td>
                <td className="px-2 py-1">
                  <span className="flex items-center gap-2">
                    <span className="h-1.5 w-16 shrink-0 overflow-hidden rounded bg-panel2">
                      <span
                        className={`block h-full rounded transition-all duration-500 ${p.cpu > 80 ? 'bg-danger' : p.cpu > 30 ? 'bg-ochre' : 'bg-olive'}`}
                        style={{ width: `${Math.min(100, p.cpu)}%` }}
                      />
                    </span>
                    <span className="tabular-nums text-soft">{p.cpu.toFixed(1)}%</span>
                  </span>
                </td>
                <td className="px-2 py-1 text-right tabular-nums text-soft">{p.mem.toFixed(1)}</td>
                <td className="px-2 py-1">
                  <span className="inline-flex items-center gap-1.5 text-[12px] text-muted">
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
