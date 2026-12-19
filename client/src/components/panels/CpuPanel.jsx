import { LuCpu } from 'react-icons/lu';
import Panel from '../Panel.jsx';
import Gauge from '../Gauge.jsx';
import Sparkline from '../Sparkline.jsx';

export default function CpuPanel({ data, history }) {
  return (
    <Panel icon={LuCpu} iconClass="text-sky-300" title="CPU" className="lg:col-span-4"
      right={<span className="text-xs text-slate-400">{data.cpu.cores} cores</span>}>
      <div className="flex items-center gap-4">
        <Gauge pct={data.cpu.load} color="#38bdf8" label="total" />
        <div className="min-w-0 flex-1 space-y-1.5">
          {data.cpu.perCore.map((v, i) => (
            <div key={i} className="flex items-center gap-2 text-[11px]">
              <span className="w-6 shrink-0 text-slate-400">C{i}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded bg-slate-800">
                <div
                  className={`h-full rounded transition-all duration-500 ${v > 80 ? 'bg-red-400' : v > 50 ? 'bg-amber-400' : 'bg-sky-400'}`}
                  style={{ width: `${Math.min(100, v)}%` }}
                />
              </div>
              <span className="w-9 shrink-0 text-right tabular-nums text-slate-300">{Math.round(v)}%</span>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-2 truncate text-[11px] text-slate-400" title={data.cpu.brand}>{data.cpu.brand}</p>
      <Sparkline values={history.cpu} color="#38bdf8" id="spark-cpu" />
    </Panel>
  );
}
