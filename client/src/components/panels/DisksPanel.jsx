import { LuHardDrive } from 'react-icons/lu';
import Panel from '../Panel.jsx';
import LedBar from '../LedBar.jsx';
import { fmtBytes } from '../../lib/format.js';

export default function DisksPanel({ data, className = '' }) {
  return (
    <Panel icon={LuHardDrive} iconClass="text-muted" title="Armazenamento" className={className}>
      <div className="space-y-2">
        {data.disks.map((d) => (
          <div key={d.mount} className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[200px_1fr_210px] sm:gap-3">
            <span className="truncate text-[13px] text-soft">
              {d.mount} <em className="not-italic text-muted">{d.fs}</em>
            </span>
            <LedBar pct={d.pct} litClass={d.pct > 90 ? 'bg-danger' : 'bg-ochre'} segments={36} />
            <span className="text-[12px] tabular-nums text-muted sm:text-right">
              {fmtBytes(d.used)} / {fmtBytes(d.size)} <span className={d.pct > 90 ? 'font-semibold text-dangerink' : 'text-soft'}>({d.pct}%)</span>
            </span>
          </div>
        ))}
      </div>
    </Panel>
  );
}
