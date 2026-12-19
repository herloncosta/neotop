import { LuActivity } from 'react-icons/lu';
import { fmtUptime } from '../lib/format.js';

export default function Header({ data, connected }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex items-center gap-3">
        <span className="rounded-lg border border-sky-400/40 bg-sky-400/10 p-2.5 shadow-[0_0_24px_rgba(56,189,248,0.25)]">
          <LuActivity className="text-sky-300" size={22} aria-hidden />
        </span>
        <div>
          <h1 className="text-2xl leading-none font-bold tracking-tight text-slate-50">
            new<span className="text-sky-400">top</span>
          </h1>
          <p className="mt-1.5 text-xs text-slate-400">
            {data.host.hostname} <span className="text-slate-600">//</span> {data.host.os} <span className="text-slate-600">//</span> {data.host.arch}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs">
        <span className="relative flex h-2 w-2">
          <span className={`absolute inline-flex h-full w-full rounded-full ${connected ? 'animate-ping bg-emerald-400 opacity-60' : 'bg-red-400 opacity-60'}`} />
          <span className={`relative inline-flex h-2 w-2 rounded-full ${connected ? 'bg-emerald-400' : 'bg-red-400'}`} />
        </span>
        <span className={connected ? 'font-semibold tracking-[0.18em] text-emerald-300 uppercase' : 'font-semibold tracking-[0.18em] text-red-300 uppercase'}>
          {connected ? 'Live' : 'Offline'}
        </span>
        <span className="text-slate-600">|</span>
        <span className="text-slate-400">up <span className="tabular-nums text-slate-200">{fmtUptime(data.uptimeSec)}</span></span>
        <span className="text-slate-600">|</span>
        <span className="tabular-nums text-slate-400">{new Date(data.ts).toLocaleTimeString()}</span>
      </div>
    </header>
  );
}
