import { Compass, FlaskConical, Mail, Palette, Plus, Settings, Sparkles } from 'lucide-react';
import { ISLANDS_BY_ID } from '../../config/islands.config';
import { EventBus, GAME_EVENTS } from '../../game/EventBus';
import { useGameStore } from '../../store/useGameStore';
import { GemIcon, GoldCoinIcon } from './PixelIcons';

export function TopHeader() {
  const {
    currentIslandId,
    playerLevel,
    playerExp,
    playerExpToNext,
    gold,
    gems,
    devPreviewMode,
    hudTheme,
    setHudTheme,
    islandResources,
    toggleDevPreviewMode,
    setSettingsOpen,
    showToast,
  } = useGameStore();

  const island = ISLANDS_BY_ID[currentIslandId];
  const resourceAmount = islandResources[currentIslandId] ?? 0;
  const expPct = Math.min(100, Math.round((playerExp / playerExpToNext) * 100));

  if (hudTheme === 'wood') {
    // Reference 01_dragon_haven_flat_desktop.jpg layout (Warm Wood + Gold trim)
    return (
      <header className="pointer-events-none fixed top-0 left-0 right-0 z-30">
        {/* Top-Center Wide Notched Wood Banner: DRAGON ISLES */}
        <div className="hidden md:flex justify-center">
          <div className="pixel-panel-wood rounded-b-xl border-t-0 px-10 py-1.5 shadow-xl">
            <span className="font-fantasy text-base lg:text-lg font-extrabold tracking-[0.18em] text-[#fde68a] drop-shadow-[0_2px_2px_rgba(0,0,0,0.85)]">
              DRAGON ISLES
            </span>
          </div>
        </div>

        {/* Top-Center/Left LV & EXP bar under banner (desktop) */}
        <div className="pointer-events-auto fixed left-1/2 top-11 hidden -translate-x-1/2 md:flex items-center gap-2 pixel-panel-wood rounded-lg px-3 py-1">
          <span className="font-pixel text-[11px] font-bold text-[#fde68a]">
            LV {playerLevel}
          </span>
          <span className="font-pixel text-[10px] text-amber-200/90">EXP</span>
          <div className="h-2.5 w-28 overflow-hidden rounded-sm border border-[#2a1709] bg-[#2a1709]/90">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-lime-400 transition-all duration-300"
              style={{ width: `${expPct}%` }}
            />
          </div>
        </div>

        {/* Top-Right Resource Bar + 3 Wood Icon Buttons */}
        <div className="pointer-events-auto fixed right-2.5 top-2 sm:right-4 sm:top-2.5 flex items-center gap-1.5 sm:gap-2">
          <div className="pixel-panel-wood flex items-center gap-2.5 sm:gap-4 rounded-lg px-2.5 py-1 sm:px-3.5 sm:py-1.5">
            <div className="flex items-center gap-1.5">
              <GoldCoinIcon className="h-4 w-4 sm:h-5 sm:w-5" />
              <span className="font-pixel text-[11px] sm:text-xs text-amber-50">
                {gold.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <GemIcon className="h-4 w-4 sm:h-5 sm:w-5" />
              <span className="font-pixel text-[11px] sm:text-xs text-sky-100">
                {gems.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center gap-1 border-l border-amber-300/30 pl-2 sm:pl-3">
              <span className="text-sm sm:text-base leading-none">{island.resource.emoji}</span>
              <span className="font-pixel text-[11px] sm:text-xs text-amber-50">
                {resourceAmount.toLocaleString()}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              toggleDevPreviewMode();
              showToast(
                !devPreviewMode
                  ? 'Dev Preview BẬT: Đã mở khóa cả 9 đảo!'
                  : 'Dev Preview TẮT.'
              );
            }}
            className={`pixel-panel-wood flex h-8 sm:h-9 items-center gap-1 rounded-lg px-2 font-pixel text-[10px] cursor-pointer ${
              devPreviewMode ? 'ring-2 ring-emerald-400 text-emerald-200' : 'text-amber-100'
            }`}
            title="Dev Preview Mode: Mở khóa cả 9 đảo"
          >
            {devPreviewMode ? <Sparkles className="h-3.5 w-3.5" /> : <FlaskConical className="h-3.5 w-3.5" />}
            <span className="hidden lg:inline">{devPreviewMode ? 'DEV ON' : 'DEV'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = hudTheme === 'wood' ? 'dark' : 'wood';
              setHudTheme(next);
              showToast(next === 'wood' ? 'HUD: Warm Wood (Mẫu 01)' : 'HUD: Dark Obsidian (Mẫu 02)');
            }}
            className="pixel-panel-wood flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg text-amber-100 hover:brightness-110 cursor-pointer"
            title="Đổi giao diện HUD (Dark Obsidian / Warm Wood)"
          >
            <Palette className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="pixel-panel-wood flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg text-amber-100 hover:brightness-110 cursor-pointer"
            title="Cài đặt"
          >
            <Settings className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => showToast('Hộp thư: Sẽ mở ở giai đoạn tiếp theo')}
            className="pixel-panel-wood hidden sm:flex h-9 w-9 items-center justify-center rounded-lg text-amber-100 hover:brightness-110 cursor-pointer"
            title="Hộp thư"
          >
            <Mail className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => EventBus.emit(GAME_EVENTS.CAMERA_RESET)}
            className="pixel-panel-wood flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg text-amber-100 hover:brightness-110 cursor-pointer"
            title="Căn giữa đảo"
          >
            <Compass className="h-4 w-4" />
          </button>
        </div>
      </header>
    );
  }

  // Default: Reference 02_ember_volcano_flat_desktop.jpg layout (Dark Obsidian + Gold trim)
  return (
    <header className="pointer-events-none fixed top-0 left-0 right-0 z-30 flex items-start justify-between gap-2 px-2.5 pt-2 sm:px-4 sm:pt-3">
      {/* Top-Left: Circular LV badge overlapping Dark Obsidian Resource Bar with [+] buttons */}
      <div className="pointer-events-auto flex items-center">
        {/* Circular Level Badge */}
        <div
          className="relative z-10 flex h-11 w-11 sm:h-13 sm:w-13 shrink-0 flex-col items-center justify-center rounded-full border-2 border-[#d9a441] bg-gradient-to-b from-[#332d29] to-[#171518] shadow-[0_3px_10px_rgba(0,0,0,0.75)]"
          title={`EXP: ${playerExp}/${playerExpToNext} (${expPct}%)`}
        >
          <span className="font-pixel text-[8px] sm:text-[9px] leading-none text-amber-300/90">
            LV
          </span>
          <span className="font-pixel text-sm sm:text-base font-bold leading-tight text-white">
            {playerLevel}
          </span>
        </div>

        {/* Attached Resource Pill */}
        <div className="pixel-panel-dark -ml-4 flex items-center gap-2 sm:gap-4 rounded-xl py-1.5 pl-6 pr-2.5 sm:py-2 sm:pl-7 sm:pr-3.5">
          {/* Gold */}
          <div className="flex items-center gap-1.5">
            <GoldCoinIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
            <div className="flex flex-col leading-none">
              <span className="hidden sm:block text-[9px] text-amber-200/80">Gold</span>
              <span className="font-pixel text-[11px] sm:text-xs text-white">
                {gold.toLocaleString()}
              </span>
            </div>
            <button
              type="button"
              onClick={() => showToast('Nạp / Thu thập Gold sẽ mở ở giai đoạn tiếp theo')}
              className="hidden sm:flex h-4 w-4 items-center justify-center rounded border border-[#d9a441]/70 bg-amber-950/70 text-[#fde047] hover:bg-amber-800/70 cursor-pointer"
            >
              <Plus className="h-2.5 w-2.5" />
            </button>
          </div>

          {/* Gems */}
          <div className="flex items-center gap-1.5 border-l border-amber-500/25 pl-2 sm:pl-3">
            <GemIcon className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
            <div className="flex flex-col leading-none">
              <span className="hidden sm:block text-[9px] text-sky-300/85">Gems</span>
              <span className="font-pixel text-[11px] sm:text-xs text-white">
                {gems.toLocaleString()}
              </span>
            </div>
            <button
              type="button"
              onClick={() => showToast('Cửa hàng Gems sẽ mở ở giai đoạn tiếp theo')}
              className="hidden sm:flex h-4 w-4 items-center justify-center rounded border border-[#d9a441]/70 bg-amber-950/70 text-[#fde047] hover:bg-amber-800/70 cursor-pointer"
            >
              <Plus className="h-2.5 w-2.5" />
            </button>
          </div>

          {/* Island-Specific Resource */}
          <div className="flex items-center gap-1.5 border-l border-amber-500/25 pl-2 sm:pl-3">
            <span className="text-sm sm:text-base leading-none">{island.resource.emoji}</span>
            <div className="flex flex-col leading-none">
              <span className="hidden sm:block text-[9px] text-orange-300/90">
                {island.resource.name}
              </span>
              <span className="font-pixel text-[11px] sm:text-xs text-white">
                {resourceAmount.toLocaleString()}
              </span>
            </div>
            <button
              type="button"
              onClick={() => showToast(`${island.resource.name}: Thu hoạch ở giai đoạn tiếp theo`)}
              className="hidden sm:flex h-4 w-4 items-center justify-center rounded border border-[#d9a441]/70 bg-amber-950/70 text-[#fde047] hover:bg-amber-800/70 cursor-pointer"
            >
              <Plus className="h-2.5 w-2.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Top-Right: Stylized DRAGON ISLES Crest + Dev Preview + Camera + Settings */}
      <div className="pointer-events-auto flex flex-col items-end gap-1.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              toggleDevPreviewMode();
              showToast(
                !devPreviewMode
                  ? 'Dev Preview BẬT: Đã mở khóa cả 9 đảo để kiểm thử!'
                  : 'Dev Preview TẮT: Áp dụng điều kiện Player Level.'
              );
            }}
            className={`flex items-center gap-1 rounded-lg border-2 px-2 py-1.5 font-pixel text-[10px] transition-all cursor-pointer ${
              devPreviewMode
                ? 'border-emerald-400 bg-emerald-950/90 text-emerald-200 shadow-[0_0_10px_rgba(52,211,153,0.45)]'
                : 'border-[#d9a441] bg-[#14161f]/85 text-amber-200 hover:bg-[#1e2230]'
            }`}
            title="Dev Preview Mode: Mở khóa tất cả 9 đảo"
          >
            {devPreviewMode ? <Sparkles className="h-3.5 w-3.5" /> : <FlaskConical className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">DEV:</span>
            <span>{devPreviewMode ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => EventBus.emit(GAME_EVENTS.CAMERA_RESET)}
            className="pixel-panel-dark flex h-8 w-8 items-center justify-center rounded-lg text-amber-200 hover:brightness-110 cursor-pointer"
            title="Căn giữa đảo"
          >
            <Compass className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setHudTheme('wood');
              showToast('HUD: Warm Wood (Mẫu 01)');
            }}
            className="pixel-panel-dark flex h-8 w-8 items-center justify-center rounded-lg text-amber-200 hover:brightness-110 cursor-pointer"
            title="Đổi giao diện HUD sang Warm Wood (Mẫu 01)"
          >
            <Palette className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="pixel-panel-dark flex h-8 w-8 items-center justify-center rounded-lg text-amber-200 hover:brightness-110 cursor-pointer"
            title="Cài đặt HUD & Debug"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>

        {/* Fantasy Title Crest on Desktop top-right matching Reference 02 */}
        <div className="hidden sm:block pointer-events-none pr-1 text-right">
          <div className="font-fantasy text-base lg:text-lg font-extrabold leading-none tracking-[0.12em] text-transparent bg-clip-text bg-gradient-to-b from-[#fef08a] via-[#f59e0b] to-[#b45309] drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)]">
            DRAGON
            <br />
            ISLES
          </div>
        </div>
      </div>
    </header>
  );
}
