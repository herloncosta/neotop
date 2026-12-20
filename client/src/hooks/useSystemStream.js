import { useEffect, useState } from 'react';

/** Assina o stream SSE da API e mantém o histórico p/ os sparklines. */
export function useSystemStream() {
  const [data, setData] = useState(null);
  const [connected, setConnected] = useState(false);
  const [history, setHistory] = useState({ cpu: [], mem: [], rx: [], tx: [] });

  useEffect(() => {
    const es = new EventSource('/api/system/stream');
    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);
    es.onmessage = (e) => {
      try {
        const snap = JSON.parse(e.data);
        setData(snap);
        setConnected(true);
        setHistory((h) => ({
          cpu: [...h.cpu.slice(-59), snap.cpu.load ?? 0],
          mem: [...h.mem.slice(-59), snap.mem.pct ?? 0],
          rx: [...h.rx.slice(-59), snap.network?.rxBps ?? 0],
          tx: [...h.tx.slice(-59), snap.network?.txBps ?? 0],
        }));
      } catch {
        /* ignore partial frames */
      }
    };
    return () => es.close();
  }, []);

  return { data, connected, history };
}
