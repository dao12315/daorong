import { Bug, Film, Palette, ShieldCheck, X } from 'lucide-react';
import { EventBus, GAME_EVENTS } from '../../game/EventBus';
import { useGameStore } from '../../store/useGameStore';
import { useStudioStore } from '../../studio/store/useStudioStore';

export function SettingsModal() {
  const {
    isSettingsOpen,
    setSettingsOpen,
    hudTheme,
    setHudTheme,
    debugOverlay,
    setDebugOverlay,
    playerLevel,
    setPlayerLevel,
    devPreviewMode,
    toggleDevPreviewMode,
  } = useGameStore();

  if (!isSettingsOpen) return null;

  const panelClass = hudTheme === 'wood' ? 'pixel-panel-wood' : 'pixel-panel-dark';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-xs"
      onClick={() => setSettingsOpen(false)}
    >
      <div
        className={`${panelClass} w-full max-w-md rounded-2xl p-4 sm:p-5 text-white`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-amber-500/30 pb-3">
          <h3 className="font-fantasy text-base sm:text-lg font-extrabold text-[#fde68a]">
            CÀI ĐẶT &amp; KIỂM THỬ
          </h3>
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            className="rounded-lg border border-amber-500/40 bg-black/40 p-1.5 text-amber-200 hover:bg-black/70 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {/* HUD Theme Selector */}
          <div>
            <div className="flex items-center gap-1.5 font-pixel text-xs text-amber-200 mb-2">
              <Palette className="h-4 w-4" />
              <span>PHONG CÁCH HUD</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setHudTheme('dark')}
                className={`rounded-xl border-2 p-2.5 text-left transition-all cursor-pointer ${
                  hudTheme === 'dark'
                    ? 'border-yellow-300 bg-[#141621] shadow-[0_0_10px_rgba(217,164,65,0.4)]'
                    : 'border-slate-600 bg-[#141621]/70 opacity-75'
                }`}
              >
                <div className="font-pixel text-xs text-amber-100">Dark Obsidian</div>
                <div className="text-[11px] text-slate-400">Tối giản, nổi bật mọi đảo</div>
              </button>

              <button
                type="button"
                onClick={() => setHudTheme('wood')}
                className={`rounded-xl border-2 p-2.5 text-left transition-all cursor-pointer ${
                  hudTheme === 'wood'
                    ? 'border-yellow-300 bg-[#5c3a1d] shadow-[0_0_10px_rgba(217,164,65,0.4)]'
                    : 'border-slate-600 bg-[#5c3a1d]/70 opacity-75'
                }`}
              >
                <div className="font-pixel text-xs text-amber-100">Warm Wood</div>
                <div className="text-[11px] text-amber-200/80">Khung gỗ cổ điển</div>
              </button>
            </div>
          </div>

          {/* Debug Grid Toggle (Shortcut: D) */}
          <div className="flex items-center justify-between rounded-xl border border-amber-500/25 bg-black/30 p-3">
            <div className="flex items-center gap-2.5">
              <Bug className="h-4 w-4 text-emerald-300" />
              <div>
                <div className="font-pixel text-xs text-amber-100">Debug Grid Overlay (Phím D)</div>
                <div className="text-[11px] text-slate-400">
                  Hiện lưới 18×18: Xanh (Walkable) vs Đỏ (Perimeter)
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const next = !debugOverlay;
                setDebugOverlay(next);
                EventBus.emit(GAME_EVENTS.TOGGLE_DEBUG, next);
              }}
              className={`rounded-lg border px-3 py-1 font-pixel text-xs cursor-pointer ${
                debugOverlay
                  ? 'border-emerald-400 bg-emerald-700 text-white'
                  : 'border-slate-600 bg-slate-800 text-slate-300'
              }`}
            >
              {debugOverlay ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Dev Preview Mode */}
          <div className="flex items-center justify-between rounded-xl border border-amber-500/25 bg-black/30 p-3">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-sky-300" />
              <div>
                <div className="font-pixel text-xs text-amber-100">Dev Preview Mode</div>
                <div className="text-[11px] text-slate-400">
                  Mở khóa tất cả 9 hòn đảo ngay lập tức
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleDevPreviewMode}
              className={`rounded-lg border px-3 py-1 font-pixel text-xs cursor-pointer ${
                devPreviewMode
                  ? 'border-emerald-400 bg-emerald-700 text-white'
                  : 'border-slate-600 bg-slate-800 text-slate-300'
              }`}
            >
              {devPreviewMode ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Quick Player Level tester */}
          <div className="rounded-xl border border-amber-500/25 bg-black/30 p-3">
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-pixel text-xs text-amber-100">Thử nghiệm Player Level</span>
              <span className="font-pixel text-xs text-[#fde047]">LV.{playerLevel}</span>
            </div>
            <input
              type="range"
              min={1}
              max={420}
              value={playerLevel}
              onChange={(e) => setPlayerLevel(Number(e.target.value))}
              className="w-full accent-amber-400 cursor-pointer"
            />
            <div className="mt-1 flex justify-between text-[10px] text-slate-400 font-pixel">
              <span>Lv.1</span>
              <span>Lv.30</span>
              <span>Lv.100</span>
              <span>Lv.200</span>
              <span>Lv.400</span>
            </div>
          </div>

          {/* Admin / Developer: Dragon Animation Studio */}
          <div className="flex items-center justify-between rounded-xl border border-amber-500/35 bg-amber-950/25 p-3">
            <div className="flex items-center gap-2.5">
              <Film className="h-4 w-4 text-amber-300" />
              <div>
                <div className="font-pixel text-xs text-amber-200">Dragon Animation Studio</div>
                <div className="text-[11px] text-slate-400">
                  Công cụ Admin/Dev quản lý rồng &amp; animation
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setSettingsOpen(false);
                useStudioStore.getState().openStudio('dashboard');
              }}
              className="rounded-lg border border-amber-400/60 bg-amber-500 px-3 py-1.5 font-pixel text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
            >
              Mở Studio
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
