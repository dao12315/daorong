import { useEffect } from 'react';
import {
  ArrowLeft,
  Bot,
  Compass,
  Download,
  Film,
  Flame,
  GitBranch,
  Image as ImageIcon,
  LayoutDashboard,
  Library,
  PlayCircle,
} from 'lucide-react';
import type { StudioModuleKey } from '../runtime/types';
import { DashboardView } from './modules/DashboardView';
import { DragonLibraryView } from './modules/DragonLibraryView';
import { AssetManagerView } from './modules/AssetManagerView';
import { AnimationEditorView } from './modules/AnimationEditorView';
import { StateManagerView } from './modules/StateManagerView';
import { MovementEditorView } from './modules/MovementEditorView';
import { BehaviorEditorView } from './modules/BehaviorEditorView';
import { DragonSimulatorView } from './modules/DragonSimulatorView';
import { ExportCenterView } from './modules/ExportCenterView';
import { useStudioStore } from './store/useStudioStore';

interface NavItem {
  key: StudioModuleKey;
  label: string;
  icon: typeof LayoutDashboard;
  milestone?: string;
}

const STUDIO_NAV: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'library', label: 'Dragon Library', icon: Library },
  { key: 'assets', label: 'Asset Manager', icon: ImageIcon },
  { key: 'animation', label: 'Animation Editor', icon: Film },
  { key: 'states', label: 'State Manager', icon: GitBranch },
  { key: 'movement', label: 'Movement Editor', icon: Compass },
  { key: 'behavior', label: 'Behavior Editor', icon: Bot },
  { key: 'simulator', label: 'Dragon Simulator', icon: PlayCircle },
  { key: 'export', label: 'Export Center', icon: Download },
];

export function DragonStudioApp() {
  const {
    isStudioOpen,
    activeModule,
    isLoaded,
    isLoading,
    speciesList,
    selectedSpeciesId,
    setActiveModule,
    selectSpecies,
    closeStudio,
    initProject,
  } = useStudioStore();

  useEffect(() => {
    if (isStudioOpen && !isLoaded && !isLoading) {
      void initProject();
    }
  }, [isStudioOpen, isLoaded, isLoading, initProject]);

  if (!isStudioOpen) return null;

  const activeNav = STUDIO_NAV.find((n) => n.key === activeModule);

  return (
    <div
      className="fixed inset-0 z-[90] flex flex-col bg-slate-950 text-slate-100 select-text"
      onKeyDown={(e) => e.stopPropagation()}
    >
      {/* Top Studio Header */}
      <header className="flex h-13 shrink-0 items-center justify-between border-b border-slate-800 bg-slate-900/95 px-4">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-400">
            <Flame className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold tracking-wide text-slate-100">
                DRAGON ANIMATION STUDIO
              </span>
              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-300">
                ADMIN / DEV
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Active Species Quick Switcher */}
          <div className="hidden sm:flex items-center gap-2">
            <span className="text-xs text-slate-400">Loài đang chọn:</span>
            <select
              value={selectedSpeciesId ?? ''}
              onChange={(e) => selectSpecies(e.target.value || null)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-200 focus:border-amber-500 focus:outline-none"
            >
              {speciesList.map((sp) => (
                <option key={sp.id} value={sp.id}>
                  {sp.name} ({sp.id})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={closeStudio}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Quay lại Game</span>
          </button>
        </div>
      </header>

      {/* Main Body: Sidebar + Content */}
      <div className="flex min-h-0 flex-1">
        {/* Sidebar */}
        <aside className="w-56 shrink-0 border-r border-slate-800 bg-slate-900/60 p-3 flex flex-col gap-1 overflow-y-auto">
          {STUDIO_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = activeModule === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveModule(item.key)}
                className={`flex items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-500/35'
                    : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.milestone && (
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[9px] text-slate-400">
                    {item.milestone}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Workspace */}
        <main className="min-w-0 flex-1 overflow-y-auto p-5">
          {isLoading ? (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
              Đang tải dữ liệu Dragon Animation Studio...
            </div>
          ) : activeModule === 'dashboard' ? (
            <DashboardView />
          ) : activeModule === 'library' ? (
            <DragonLibraryView />
          ) : activeModule === 'assets' ? (
            <AssetManagerView />
          ) : activeModule === 'animation' ? (
            <AnimationEditorView />
          ) : activeModule === 'states' ? (
            <StateManagerView />
          ) : activeModule === 'movement' ? (
            <MovementEditorView />
          ) : activeModule === 'behavior' ? (
            <BehaviorEditorView />
          ) : activeModule === 'simulator' ? (
            <DragonSimulatorView />
          ) : activeModule === 'export' ? (
            <ExportCenterView />
          ) : (
            <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-8 text-center">
              <div className="rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1 font-mono text-xs text-amber-300">
                Milestone {activeNav?.milestone}
              </div>
              <h3 className="mt-3 text-lg font-bold text-slate-100">{activeNav?.label}</h3>
              <p className="mt-1 max-w-md text-xs text-slate-400">
                Module này nằm trong lộ trình <strong>{activeNav?.milestone}</strong> và sẽ được triển khai ở bước tiếp theo sau khi hoàn tất M1 – Foundation.
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
