import { LuActivity } from 'react-icons/lu';

export default function LoadingState({ connected }) {
  return (
    <main className="tech-bg min-h-screen text-slate-200">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 p-6 pt-24">
        <LuActivity className="animate-pulse text-sky-400" size={36} aria-hidden />
        <p className="text-sm text-slate-400">
          {connected ? 'Recebendo telemetria' : 'Estabelecendo conexão SSE com /api/system/stream'}...
        </p>
        <div className="h-1.5 w-56 overflow-hidden rounded bg-slate-800">
          <div className="h-full w-1/3 animate-[loadingbar_1.2s_ease-in-out_infinite] bg-sky-400" />
        </div>
        <style>{`@keyframes loadingbar { 0% { transform: translateX(-100%);} 100% { transform: translateX(300%);} }`}</style>
      </div>
    </main>
  );
}
