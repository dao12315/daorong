import { ArrowUpCircle, Lock, MapPin, Sparkles, X } from 'lucide-react';
import { ISLANDS_BY_ID } from '../../config/islands.config';
import { useGameStore } from '../../store/useGameStore';
import { GoldCoinIcon } from '../hud/PixelIcons';

export function IslandDetailModal() {
  const {
    currentIslandId,
    isIslandDetailOpen,
    setIslandDetailOpen,
    islandStates,
    hudTheme,
    gold,
    upgradeCurrentIsland,
  } = useGameStore();

  if (!isIslandDetailOpen) return null;

  const island = ISLANDS_BY_ID[currentIslandId];
  const state = islandStates[currentIslandId];
  const upgradeCost = state.level * 1200;
  const canAfford = gold >= upgradeCost;
  const panelClass = hudTheme === 'wood' ? 'pixel-panel-wood' : 'pixel-panel-dark';

  const pois = island.perimeterDecor.filter((d) => d.poiKind);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-xs"
      onClick={() => setIslandDetailOpen(false)}
    >
      <div
        className={`${panelClass} w-full max-w-lg rounded-2xl p-4 sm:p-5 text-white`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-amber-500/30 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">{island.resource.emoji}</span>
            <div>
              <h3 className="font-fantasy text-lg font-extrabold text-[#fde68a]">
                {island.name}
              </h3>
              <p className="font-pixel text-[11px] text-amber-200/80">
                Island Lv.{state.level} • Mở ở Player Lv.{island.unlockPlayerLevel}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIslandDetailOpen(false)}
            className="rounded-lg border border-amber-500/40 bg-black/40 p-1.5 text-amber-200 hover:bg-black/70 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Description */}
        <p className="mt-3 text-xs sm:text-sm leading-relaxed text-slate-200">
          {island.description}
        </p>

        {/* Dragon Slots Section (UI-only in Phase 1, 6 default -> 9 max) */}
        <div className="mt-4 rounded-xl border border-amber-500/30 bg-black/35 p-3">
          <div className="flex items-center justify-between">
            <span className="font-pixel text-xs text-amber-200">
              DRAGON SLOTS ({state.occupiedDragons}/{state.maxSlots})
            </span>
            <span className="text-[11px] text-emerald-300">
              Tối đa 9 slots (mở thêm khi nâng cấp đảo)
            </span>
          </div>

          <div className="mt-2.5 grid grid-cols-3 gap-2">
            {Array.from({ length: 9 }, (_, i) => {
              const slotNum = i + 1;
              const unlocked = slotNum <= state.maxSlots;
              const unlockHintLv = slotNum <= 6 ? 1 : (slotNum - 6) * 2;
              return (
                <div
                  key={slotNum}
                  className={`flex flex-col items-center justify-center rounded-lg border py-2 px-1 text-center ${
                    unlocked
                      ? 'border-emerald-400/40 bg-emerald-950/30 text-emerald-200'
                      : 'border-slate-600/50 bg-slate-900/50 text-slate-400'
                  }`}
                >
                  {unlocked ? (
                    <>
                      <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                      <span className="mt-1 font-pixel text-[10px]">Slot #{slotNum}</span>
                      <span className="text-[9px] text-slate-300">Trống (Giai đoạn 2)</span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5 text-slate-500" />
                      <span className="mt-1 font-pixel text-[10px]">Slot #{slotNum}</span>
                      <span className="text-[9px] text-slate-400">Đảo Lv.{unlockHintLv}</span>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Perimeter Landmarks / POIs */}
        <div className="mt-3 rounded-xl border border-amber-500/25 bg-black/25 p-3">
          <div className="flex items-center gap-1.5 font-pixel text-[11px] text-amber-200">
            <MapPin className="h-3.5 w-3.5" />
            <span>ĐIỂM TƯƠNG TÁC VIỀN ĐẢO ({pois.length} POIs)</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {pois.map((poi, idx) => (
              <span
                key={`${poi.type}-${idx}`}
                className="rounded-md border border-amber-500/30 bg-amber-950/40 px-2 py-0.5 font-pixel text-[10px] text-amber-100"
              >
                {poi.poiKind} ({poi.gridX},{poi.gridY})
              </span>
            ))}
          </div>
        </div>

        {/* Upgrade Footer */}
        <div className="mt-4 flex items-center justify-between gap-3 pt-1">
          <div className="text-xs text-slate-300">
            Lòng đảo <span className="text-emerald-300 font-semibold">12×12</span> phẳng &amp; sạch
            sẵn sàng thả rồng ở Giai đoạn 2.
          </div>

          <button
            type="button"
            onClick={upgradeCurrentIsland}
            className={`flex shrink-0 items-center gap-2 rounded-xl border-2 px-3.5 py-2 font-pixel text-xs transition-all cursor-pointer active:scale-95 ${
              canAfford
                ? 'border-yellow-300 bg-gradient-to-b from-amber-500 to-amber-700 text-white hover:brightness-110'
                : 'border-slate-600 bg-slate-800 text-slate-400'
            }`}
          >
            <ArrowUpCircle className="h-4 w-4" />
            <span>Nâng cấp</span>
            <span className="flex items-center gap-1 rounded bg-black/35 px-1.5 py-0.5">
              <GoldCoinIcon className="h-3.5 w-3.5" />
              {upgradeCost.toLocaleString()}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
