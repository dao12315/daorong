import {
  Activity,
  Database,
  Film,
  GitBranch,
  Image as ImageIcon,
  Layers,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { ISLANDS_CONFIG } from '../../config/islands.config';
import { useStudioStore } from '../store/useStudioStore';

export function DashboardView() {
  const {
    speciesList,
    assets,
    islandConfigs,
    sampleInstances,
    setActiveModule,
    resetProjectToSeed,
  } = useStudioStore();

  const totalAnimations = speciesList.reduce((acc, s) => acc + s.animations.length, 0);
  const totalStates = speciesList.reduce((acc, s) => acc + s.states.length, 0);
  const configuredIslands = Object.values(islandConfigs).filter((c) => c.spawns.length > 0).length;

  const stats = [
    {
      label: 'Loài rồng (Species)',
      value: speciesList.length,
      icon: Layers,
      accent: 'text-amber-400 bg-amber-500/10 border-amber-500/25',
    },
    {
      label: 'Tài nguyên ảnh (Assets)',
      value: assets.length,
      icon: ImageIcon,
      accent: 'text-sky-400 bg-sky-500/10 border-sky-500/25',
    },
    {
      label: 'Animation Clips',
      value: totalAnimations,
      icon: Film,
      accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
    },
    {
      label: 'Trạng thái (States)',
      value: totalStates,
      icon: GitBranch,
      accent: 'text-purple-400 bg-purple-500/10 border-purple-500/25',
    },
    {
      label: 'Cá thể (Instances)',
      value: sampleInstances.length,
      icon: Sparkles,
      accent: 'text-pink-400 bg-pink-500/10 border-pink-500/25',
    },
    {
      label: 'Đảo đã cấu hình spawn',
      value: `${configuredIslands} / ${ISLANDS_CONFIG.length}`,
      icon: Activity,
      accent: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/25',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100">
            Dragon Animation Studio — Tổng quan
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Quản lý tập trung tài nguyên sprite, animation, state machine, chuyển động và hành vi AI cho 9 hòn đảo.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Khôi phục dữ liệu Studio về trạng thái mặc định ban đầu?')) {
                void resetProjectToSeed();
              }
            }}
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-700 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Seed Data</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModule('library')}
            className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Mở Dragon Library</span>
          </button>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5"
            >
              <div className="flex items-center justify-between">
                <span className={`rounded-lg border p-1.5 ${item.accent}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-3 text-2xl font-bold text-slate-100">{item.value}</div>
              <div className="mt-0.5 text-xs text-slate-400">{item.label}</div>
            </div>
          );
        })}
      </div>

      {/* Species Snapshot + Storage Info */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-xl border border-slate-800 bg-slate-900/80 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-200">Loài rồng trong thư viện</h3>
            <button
              type="button"
              onClick={() => setActiveModule('library')}
              className="text-xs text-amber-400 hover:text-amber-300 cursor-pointer"
            >
              Quản lý tất cả →
            </button>
          </div>
          <div className="space-y-2">
            {speciesList.map((sp) => (
              <div
                key={sp.id}
                className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2.5"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg border border-slate-700 bg-slate-900">
                    {sp.avatarSrc ? (
                      <img
                        src={sp.avatarSrc}
                        alt={sp.name}
                        className="h-full w-full object-cover"
                        style={{ imageRendering: 'pixelated' }}
                      />
                    ) : (
                      <span className="text-lg">🐉</span>
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-100">{sp.name}</span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                        {sp.id}
                      </span>
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium uppercase text-amber-300">
                        {sp.element}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400">
                      {sp.animations.length} animations • {sp.states.length} states • v{sp.version}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    useStudioStore.getState().selectSpecies(sp.id);
                    setActiveModule('library');
                  }}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-700 cursor-pointer"
                >
                  Chi tiết
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
            <Database className="h-4 w-4 text-emerald-400" />
            <span>Trạng thái Project &amp; Lưu trữ</span>
          </div>
          <p className="text-xs leading-relaxed text-slate-400">
            Dữ liệu Studio được lưu trực tiếp trong <span className="font-mono text-slate-300">IndexedDB</span> của trình duyệt (hỗ trợ ảnh PNG/WebP/SpriteSheet dung lượng lớn).
          </p>
          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-400">Milestone hiện tại:</span>
              <span className="font-semibold text-emerald-400">M1 – Foundation</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Engine Gameplay:</span>
              <span className="font-mono text-slate-200">Phaser 3.88 (Iso 18×18)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Số hòn đảo:</span>
              <span className="font-mono text-slate-200">9 Islands</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
