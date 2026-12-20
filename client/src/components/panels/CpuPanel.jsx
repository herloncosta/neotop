import { LuCpu } from 'react-icons/lu';
import Panel from '../Panel.jsx';
import Gauge from '../Gauge.jsx';
import Sparkline from '../Sparkline.jsx';

export default function CpuPanel({ data, history }) {
  return (
    <Panel icon={LuCpu} iconClass="text-muted" title="CPU" className="lg:col-span-4"
      right={<span className="text-[13px] text-muted">{data.cpu.cores} cores</span>}>
      <div className="flex items-center gap-4">
        <Gauge pct={data.cpu.load} color="#E0813D" label="total" />
        <div className="min-w-0 flex-1 space-y-1.5">
          {data.cpu.perCore.map((v, i) => (
            <div key={i} className="flex items-center gap-2 text-[12px]">
              <span className="w-6 shrink-0 text-muted">C{i}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded bg-panel2">
                <div
                  className={`h-full rounded transition-all duration-500 ${v > 80 ? 'bg-danger' : v > 50 ? 'bg-ochre' : 'bg-olive'}`}
                  style={{ width: `${Math.min(100, v)}%` }}
                />
              </div>
              <span className="w-9 shrink-0 text-right tabular-nums text-soft">{Math.round(v)}%</span>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-2 truncate text-[12px] text-muted" title={data.cpu.brand}>{data.cpu.brand}</p>
      <Sparkline values={history.cpu} color="#E0813D" id="spark-cpu" />
    </Panel>
  );
}
