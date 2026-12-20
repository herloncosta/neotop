import { useSystemStream } from './hooks/useSystemStream.js';
import Header from './components/Header.jsx';
import LoadingState from './components/LoadingState.jsx';
import CpuPanel from './components/panels/CpuPanel.jsx';
import MemoryPanel from './components/panels/MemoryPanel.jsx';
import LoadPanel from './components/panels/LoadPanel.jsx';
import DisksPanel from './components/panels/DisksPanel.jsx';
import ProcessesPanel from './components/panels/ProcessesPanel.jsx';
import NetworkPanel from './components/panels/NetworkPanel.jsx';
import DirsPanel from './components/panels/DirsPanel.jsx';

export default function App() {
  const { data, connected, history } = useSystemStream();

  if (!data) return <LoadingState connected={connected} />;

  return (
    <main className="flex min-h-dvh flex-col text-soft lg:h-dvh lg:overflow-hidden">
      <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-3 p-4 sm:p-5 lg:min-h-0">
        <div className="shrink-0">
          <Header data={data} connected={connected} />
        </div>

        <div className="grid shrink-0 gap-3 lg:grid-cols-12">
          <CpuPanel data={data} history={history} />
          <MemoryPanel data={data} history={history} />
          <LoadPanel data={data} />
        </div>

        <div className="grid shrink-0 gap-3 lg:grid-cols-12">
          <DisksPanel data={data} className="lg:col-span-8" />
          <NetworkPanel data={data} history={history} className="lg:col-span-4" />
        </div>
        <div className="grid min-h-0 gap-3 lg:flex-1 lg:grid-cols-12">
          <ProcessesPanel data={data} className="lg:col-span-8" />
          <DirsPanel className="lg:col-span-4" />
        </div>
      </div>
    </main>
  );
}
