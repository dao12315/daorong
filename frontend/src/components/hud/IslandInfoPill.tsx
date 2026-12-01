import { ISLANDS_BY_ID } from '../../config/islands.config';
import { useGameStore } from '../../store/useGameStore';

export function IslandInfoPill() {
  const { currentIslandId, islandStates, hudTheme, setIslandDetailOpen } = useGameStore();
  const island = ISLANDS_BY_ID[currentIslandId];
  const state = islandStates[currentIslandId];
  const pct = Math.min(100, Math.round((state.exp / state.expToNext) * 100));
  const isWood = hudTheme === 'wood';
  const panelClass = isWood ? 'pixel-panel-wood' : 'pixel-panel-dark';

  return (
    <button
      type="button"
      onClick={() => setIslandDetailOpen(true)}
      className={`${panelClass} fixed left-2.5 ${
        isWood ? 'top-2.5 sm:left-4 sm:top-3' : 'top-[58px] sm:left-4 sm:top-[70px]'
      } z-30 flex flex-col gap-1 rounded-full px-3 py-1 sm:px-4 sm:py-1.5 text-left transition-transform hover:scale-[1.02] active:scale-95 cursor-pointer max-w-[235px] sm:max-w-none`}
      title="Nhấn để xem chi tiết & nâng cấp đảo"
    >
      <div className="flex items-center gap-2">
        <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[#d9a441] bg-black/40 text-xs leading-none">
          {island.resource.emoji}
        </span>
        <span className="font-fantasy text-xs sm:text-sm font-bold text-amber-100 whitespace-nowrap truncate">
          {island.name}
        </span>
        <span className="text-amber-400/75">•</span>
        <span className="font-pixel text-[10px] sm:text-xs text-[#fde047] whitespace-nowrap">
          Lv.{state.level}
        </span>
        <span className="text-amber-400/75">•</span>
        <span className="font-pixel text-[10px] sm:text-xs text-amber-100 whitespace-nowrap">
          {state.occupiedDragons}/{state.maxSlots} Dragons
        </span>
      </div>

      {/* Slim upgrade progress bar */}
      <div className="h-1 w-full overflow-hidden rounded-full bg-black/55">
        <div
          className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </button>
  );
}
