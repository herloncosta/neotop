import { LuActivity } from 'react-icons/lu';
import { fmtUptime } from '../lib/format.js';

export default function Header({ data, connected }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex items-center gap-3">
        <span className="rounded-lg border border-line bg-panel p-2.5">
          <LuActivity className="text-accent" size={22} aria-hidden />
        </span>
        <div>
          <h1 className="text-[26px] leading-none font-bold tracking-tight text-ink">
            neo<span className="text-accent">top</span>
          </h1>
          <p className="mt-1.5 text-[13px] text-muted">
            {data.host.hostname} <span className="text-muted">//</span> {data.host.os} <span className="text-muted">//</span> {data.host.arch}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-3 rounded-lg border border-line bg-panel px-3 py-2 text-[13px]">
        <span className="relative flex h-2 w-2">
          <span className={`absolute inline-flex h-full w-full rounded-full ${connected ? 'animate-ping bg-olive opacity-60' : 'bg-danger opacity-60'}`} />
          <span className={`relative inline-flex h-2 w-2 rounded-full ${connected ? 'bg-olive' : 'bg-danger'}`} />
        </span>
        <span className={connected ? 'font-semibold tracking-[0.18em] text-olive uppercase' : 'font-semibold tracking-[0.18em] text-dangerink uppercase'}>
          {connected ? 'Live' : 'Offline'}
        </span>
        <span className="text-muted">|</span>
        <span className="text-muted">up <span className="tabular-nums text-soft">{fmtUptime(data.uptimeSec)}</span></span>
        <span className="text-muted">|</span>
        <span className="tabular-nums text-muted">{new Date(data.ts).toLocaleTimeString()}</span>
      </div>
    </header>
  );
}
