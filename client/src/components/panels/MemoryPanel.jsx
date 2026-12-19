import { LuMemoryStick } from 'react-icons/lu';
import Panel from '../Panel.jsx';
import LedBar from '../LedBar.jsx';
import Sparkline from '../Sparkline.jsx';
import { fmtBytes } from '../../lib/format.js';

export default function MemoryPanel({ data, history }) {
  return (
    <Panel icon={LuMemoryStick} iconClass="text-violet-300" title="Memória" className="lg:col-span-4"
      right={<span className="text-lg font-bold tabular-nums text-slate-50">{data.mem.pct}<span className="text-xs text-slate-400">%</span></span>}>
      <LedBar pct={data.mem.pct} litClass="bg-violet-400" />
      <dl className="mt-2 grid grid-cols-3 gap-2 text-center">
        {[
          ['usado', fmtBytes(data.mem.used)],
          ['livre', fmtBytes(data.mem.free)],
          ['total', fmtBytes(data.mem.total)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-md bg-slate-800/50 px-2 py-1.5">
            <dt className="text-[9px] tracking-[0.18em] text-slate-400 uppercase">{k}</dt>
            <dd className="mt-0.5 text-xs font-semibold tabular-nums text-slate-200">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-[11px] text-slate-400">
        disponível <span className="tabular-nums text-slate-300">{fmtBytes(data.mem.available)}</span>
        {data.mem.swapTotal ? <> · swap <span className="tabular-nums text-slate-300">{fmtBytes(data.mem.swapUsed)} / {fmtBytes(data.mem.swapTotal)}</span></> : ''}
      </p>
      <Sparkline values={history.mem} color="#a78bfa" id="spark-mem" />
    </Panel>
  );
}
