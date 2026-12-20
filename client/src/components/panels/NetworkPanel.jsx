import { LuArrowDown, LuArrowUp, LuNetwork } from 'react-icons/lu';
import Panel from '../Panel.jsx';
import Sparkline from '../Sparkline.jsx';
import { fmtBytes } from '../../lib/format.js';

const rate = (bps) => `${fmtBytes(bps)}/s`;
const PROVIDERS = ['Google', 'Cloudflare', 'Azure', 'AWS'];

const pingDot = (p) =>
  !p.ok ? 'bg-danger' : p.pingMs < 50 ? 'bg-olive' : p.pingMs < 120 ? 'bg-ochre' : 'bg-danger';

export default function NetworkPanel({ data, history, className = '' }) {
  const net = data.network;
  const ifaces = (net?.interfaces || []).slice(0, 4);
  const rx = history?.rx || [];
  const tx = history?.tx || [];
  const scaleMax = Math.max(1, ...rx, ...tx);
  const pings = net?.ping?.length ? net.ping : PROVIDERS.map((name) => ({ name, ok: false, pending: true }));

  return (
    <Panel icon={LuNetwork} iconClass="text-muted" title="Rede" className={className}
      right={<span className="text-[12px] text-muted">tempo real</span>}>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <LuArrowDown className="text-olive" size={15} aria-hidden />
          <span className="text-[19px] font-bold tabular-nums text-ink">{rate(net?.rxBps)}</span>
        </span>
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <LuArrowUp className="text-ochre" size={15} aria-hidden />
          <span className="text-[19px] font-bold tabular-nums text-ink">{rate(net?.txBps)}</span>
        </span>
        <span className="text-[12px] text-muted">recebido · enviado</span>
      </div>

      <div className="relative mt-3 h-14" aria-hidden>
        <Sparkline values={rx} color="#A3B86B" id="spark-rx" scaleMax={scaleMax} className="absolute inset-0 h-full w-full" />
        <Sparkline values={tx} color="#D9A441" id="spark-tx" scaleMax={scaleMax} className="absolute inset-0 h-full w-full" />
      </div>

      <div className="mt-3 border-t border-line pt-3">
        {ifaces.length ? (
          <ul className="space-y-1.5 text-[12px]">
            {ifaces.map((i) => (
              <li key={i.name} className="flex items-baseline gap-2">
                <span className="min-w-0 flex-1 truncate font-medium text-soft" title={i.name}>{i.name}</span>
                <span className="shrink-0 tabular-nums text-muted">
                  <span className="text-olive">↓</span> <span className="text-soft">{rate(i.rxBps)}</span>
                  {'  '}<span className="text-ochre">↑</span> <span className="text-soft">{rate(i.txBps)}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[12px] text-muted">Nenhuma interface de rede (exceto loopback).</p>
        )}
      </div>

      <div className="mt-3 border-t border-line pt-3">
        <p className="mb-2 text-[12px] text-muted">Ping/jitter em ms <span className="text-faint">(a cada 10s)</span></p>
        <ul className="grid grid-cols-2 gap-1.5">
          {pings.map((p) => (
            <li key={p.name} title={p.target || p.name}
              className="flex items-center gap-1.5 rounded-md bg-panel2 px-2 py-1.5 text-[12px]">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${p.pending ? 'bg-faint' : pingDot(p)}`} aria-hidden />
              <span className="min-w-0 flex-1 truncate font-medium text-soft">{p.name}</span>
              <span className="shrink-0 whitespace-nowrap tabular-nums text-muted">
                {p.pending ? '…' : p.ok ? `${Math.round(p.pingMs)}/${Math.round(p.jitterMs)} ms` : '—'}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[12px] text-muted">
          desde o boot <span className="tabular-nums text-soft">↓ {fmtBytes(net?.rxBytes)}</span>
          {' · '}<span className="tabular-nums text-soft">↑ {fmtBytes(net?.txBytes)}</span>
        </p>
      </div>
    </Panel>
  );
}
