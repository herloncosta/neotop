import { LuArrowDown, LuArrowUp, LuNetwork } from 'react-icons/lu';
import Panel from '../Panel.jsx';
import { fmtBytes } from '../../lib/format.js';

const rate = (bps) => `${fmtBytes(bps)}/s`;

export default function NetworkPanel({ data, className = '' }) {
  const net = data.network;
  const ifaces = (net?.interfaces || []).slice(0, 4);

  return (
    <Panel icon={LuNetwork} iconClass="text-muted" title="Rede" className={className}
      right={<span className="text-[12px] text-muted">tempo real</span>}>
      <div className="flex items-baseline gap-5">
        <span className="flex items-center gap-1.5">
          <LuArrowDown className="text-olive" size={15} aria-hidden />
          <span className="text-[19px] font-bold tabular-nums text-ink">{rate(net?.rxBps)}</span>
        </span>
        <span className="flex items-center gap-1.5">
          <LuArrowUp className="text-ochre" size={15} aria-hidden />
          <span className="text-[19px] font-bold tabular-nums text-ink">{rate(net?.txBps)}</span>
        </span>
        <span className="text-[12px] text-muted">recebido · enviado</span>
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
        <p className="mt-2 text-[12px] text-muted">
          desde o boot <span className="tabular-nums text-soft">↓ {fmtBytes(net?.rxBytes)}</span>
          {' · '}<span className="tabular-nums text-soft">↑ {fmtBytes(net?.txBytes)}</span>
        </p>
      </div>
    </Panel>
  );
}
