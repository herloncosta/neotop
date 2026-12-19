import { LuHardDrive } from 'react-icons/lu';
import Panel from '../Panel.jsx';
import LedBar from '../LedBar.jsx';
import { fmtBytes } from '../../lib/format.js';

export default function DisksPanel({ data }) {
  return (
    <Panel icon={LuHardDrive} iconClass="text-amber-300" title="Armazenamento">
      <div className="space-y-2">
        {data.disks.map((d) => (
          <div key={d.mount} className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[200px_1fr_210px] sm:gap-3">
            <span className="truncate text-xs text-slate-300">
              {d.mount} <em className="not-italic text-slate-500">{d.fs}</em>
            </span>
            <LedBar pct={d.pct} litClass={d.pct > 90 ? 'bg-red-400' : 'bg-amber-400'} segments={36} />
            <span className="text-[11px] tabular-nums text-slate-400 sm:text-right">
              {fmtBytes(d.used)} / {fmtBytes(d.size)} <span className={d.pct > 90 ? 'font-semibold text-red-300' : 'text-slate-200'}>({d.pct}%)</span>
            </span>
          </div>
        ))}
      </div>
    </Panel>
  );
}
