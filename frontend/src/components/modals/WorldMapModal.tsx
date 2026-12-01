import { useMemo } from 'react';
import { ArrowLeft, Check, Lock } from 'lucide-react';
import { ISLANDS_CONFIG, IslandId } from '../../config/islands.config';
import {
  getPixelCloudDataUrl,
  getWorldMapAirshipDataUrl,
  getWorldMapIslandDataUrl,
} from '../../game/assets/WorldMapArtGenerator';
import { EventBus, GAME_EVENTS } from '../../game/EventBus';
import { useGameStore } from '../../store/useGameStore';
import { GemIcon, GoldCoinIcon } from '../hud/PixelIcons';

export function WorldMapModal() {
  const {
    isWorldMapOpen,
    setWorldMapOpen,
    currentIslandId,
    setCurrentIsland,
    setTransitioningTo,
    gold,
    gems,
    playerLevel,
    devPreviewMode,
    toggleDevPreviewMode,
    isIslandUnlocked,
    islandStates,
    showToast,
  } = useGameStore();

  const islandUrls = useMemo(() => {
    const map = {} as Record<IslandId, string>;
    for (const isl of ISLANDS_CONFIG) {
      map[isl.id] = getWorldMapIslandDataUrl(isl.id);
    }
    return map;
  }, []);

  const airshipUrl = useMemo(() => getWorldMapAirshipDataUrl(), []);
  const cloudUrl = useMemo(() => getPixelCloudDataUrl(), []);

  if (!isWorldMapOpen) return null;

  const handleSelectIsland = (islandId: IslandId) => {
    const unlocked = isIslandUnlocked(islandId);
    const target = ISLANDS_CONFIG.find((i) => i.id === islandId)!;

    if (!unlocked) {
      showToast(
        `Cần Player Lv.${target.unlockPlayerLevel} để mở khóa ${target.name} (hoặc bật Dev Preview).`
      );
      return;
    }

    if (islandId === currentIslandId) {
      setWorldMapOpen(false);
      return;
    }

    setWorldMapOpen(false);
    setTransitioningTo(islandId);

    window.setTimeout(() => {
      setCurrentIsland(islandId);
      EventBus.emit(GAME_EVENTS.SWITCH_ISLAND, { islandId });
    }, 260);

    window.setTimeout(() => {
      setTransitioningTo(null);
    }, 680);
  };

  const routePoints = ISLANDS_CONFIG.map((isl) => ({
    id: isl.id,
    x: isl.mapPosition.xPct * 10,
    y: isl.mapPosition.yPct * 6,
  }));

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-gradient-to-b from-[#5eb8f5] via-[#9fd9fc] to-[#d6f0ff]">
      {/* Sunbeams from top-left matching reference 03 */}
      <div
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          background:
            'repeating-conic-gradient(from 290deg at 10% 0%, rgba(255,255,255,0.5) 0deg 10deg, transparent 10deg 24deg)',
        }}
      />

      {/* Ambient pixel clouds in sky background */}
      <img
        src={cloudUrl}
        alt=""
        className="pointer-events-none absolute left-[4%] top-[8%] w-36 opacity-80"
        style={{ imageRendering: 'pixelated' }}
      />
      <img
        src={cloudUrl}
        alt=""
        className="pointer-events-none absolute right-[6%] top-[12%] w-44 opacity-85"
        style={{ imageRendering: 'pixelated' }}
      />
      <img
        src={cloudUrl}
        alt=""
        className="pointer-events-none absolute left-[38%] bottom-[8%] w-40 opacity-65"
        style={{ imageRendering: 'pixelated' }}
      />

      {/* Top Bar matching reference 03 */}
      <div className="relative z-10 flex items-center justify-between gap-2 px-3 py-2.5 sm:px-5 sm:py-3">
        <button
          type="button"
          onClick={() => setWorldMapOpen(false)}
          className="pixel-panel-wood flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-fantasy text-xs sm:text-sm font-bold text-amber-100 hover:brightness-110 active:scale-95 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4 text-[#fde047]" />
          <span>BACK</span>
        </button>

        {/* Center Title Banner */}
        <div className="pixel-panel-wood rounded-xl px-6 py-1.5 sm:px-12 sm:py-2 shadow-xl">
          <h2 className="font-fantasy text-sm sm:text-xl font-extrabold tracking-[0.18em] text-[#fde68a] drop-shadow">
            WORLD MAP
          </h2>
        </div>

        {/* Right Currencies + Dev Unlock Quick Toggle */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleDevPreviewMode}
            className={`hidden md:flex items-center gap-1 rounded-lg border-2 px-2.5 py-1.5 font-pixel text-[10px] cursor-pointer ${
              devPreviewMode
                ? 'border-emerald-400 bg-emerald-950/90 text-emerald-200'
                : 'border-[#d9a441] bg-[#161822]/85 text-amber-200'
            }`}
          >
            DEV: {devPreviewMode ? 'ALL UNLOCKED' : `LV.${playerLevel}`}
          </button>

          <div className="pixel-panel-wood flex items-center gap-3 sm:gap-5 rounded-lg px-3 py-1.5 sm:px-4">
            <div className="flex items-center gap-1.5">
              <GoldCoinIcon className="h-4 w-4 sm:h-5 sm:w-5" />
              <div className="leading-none">
                <div className="hidden sm:block font-pixel text-[8px] text-amber-200">GOLD</div>
                <div className="font-pixel text-[11px] sm:text-xs text-white">
                  {gold.toLocaleString()}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 border-l border-amber-300/30 pl-3">
              <GemIcon className="h-4 w-4 sm:h-5 sm:w-5" />
              <div className="leading-none">
                <div className="hidden sm:block font-pixel text-[8px] text-sky-200">GEMS</div>
                <div className="font-pixel text-[11px] sm:text-xs text-white">
                  {gems.toLocaleString()}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Desktop 9-Island Spatial Map (>= md) */}
      <div className="relative z-10 hidden md:block flex-1 w-full max-w-[1220px] mx-auto my-1">
        {/* Curved dotted flight routes */}
        <svg
          viewBox="0 0 1000 600"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          {routePoints.slice(0, -1).map((pt, idx) => {
            const next = routePoints[idx + 1];
            const midX = (pt.x + next.x) / 2;
            const midY = (pt.y + next.y) / 2 - (idx === 3 ? 18 : 24);
            const pathD = `M ${pt.x} ${pt.y} Q ${midX} ${midY} ${next.x} ${next.y}`;
            return (
              <path
                key={pt.id}
                d={pathD}
                fill="none"
                stroke="#334155"
                strokeOpacity="0.65"
                strokeWidth="3.5"
                strokeDasharray="5 9"
                strokeLinecap="round"
              />
            );
          })}
        </svg>

        {/* Pixel Airships gliding along routes */}
        {[
          { left: '23%', top: '21%', delay: '0s' },
          { left: '68%', top: '21%', delay: '1.1s' },
          { left: '20%', top: '49%', delay: '0.6s' },
          { left: '59%', top: '60%', delay: '1.8s' },
          { left: '78%', top: '60%', delay: '2.3s' },
        ].map((pos, idx) => (
          <img
            key={idx}
            src={airshipUrl}
            alt=""
            className="pointer-events-none absolute w-11 animate-float-slow drop-shadow-md"
            style={{ left: pos.left, top: pos.top, animationDelay: pos.delay, imageRendering: 'pixelated' }}
          />
        ))}

        {/* 9 Pixel-Art Island Nodes */}
        {ISLANDS_CONFIG.map((island) => {
          const unlocked = isIslandUnlocked(island.id);
          const isCurrent = island.id === currentIslandId;
          const st = islandStates[island.id];

          return (
            <button
              key={island.id}
              type="button"
              onClick={() => handleSelectIsland(island.id)}
              style={{
                left: `${island.mapPosition.xPct}%`,
                top: `${island.mapPosition.yPct}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className="group absolute flex flex-col items-center cursor-pointer focus:outline-none"
            >
              <div
                className={`relative h-32 w-44 lg:h-36 lg:w-48 transition-transform duration-200 group-hover:scale-105 ${
                  unlocked ? '' : 'grayscale-[45%] brightness-90'
                }`}
              >
                {isCurrent && (
                  <div className="absolute inset-1 rounded-full border-2 border-dashed border-yellow-300 bg-yellow-300/10 animate-pulse" />
                )}

                <img
                  src={islandUrls[island.id]}
                  alt={island.name}
                  className="h-full w-full object-contain drop-shadow-[0_8px_10px_rgba(15,23,42,0.35)]"
                  style={{ imageRendering: 'pixelated' }}
                />

                {/* Clouds & Padlock over locked islands matching reference 03 */}
                {!unlocked && (
                  <>
                    <img
                      src={cloudUrl}
                      alt=""
                      className="pointer-events-none absolute -left-4 top-6 w-24 opacity-85"
                      style={{ imageRendering: 'pixelated' }}
                    />
                    <img
                      src={cloudUrl}
                      alt=""
                      className="pointer-events-none absolute -right-4 top-8 w-24 opacity-85"
                      style={{ imageRendering: 'pixelated' }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-slate-300 bg-slate-800/90 shadow-xl">
                        <Lock className="h-5 w-5 text-slate-100" />
                      </div>
                    </div>
                  </>
                )}

                {isCurrent && (
                  <span className="absolute top-1 right-2 flex items-center gap-0.5 rounded-full border border-emerald-300 bg-emerald-600 px-2 py-0.5 font-pixel text-[9px] text-white shadow">
                    <Check className="h-2.5 w-2.5" /> HERE
                  </span>
                )}
              </div>

              {/* Ribbon Name & Level Tag matching reference 03 */}
              <div className="-mt-3 flex flex-col items-center">
                <div
                  className={`rounded-md border-2 px-3.5 py-0.5 shadow-md ${
                    unlocked
                      ? isCurrent
                        ? 'border-yellow-200 bg-gradient-to-b from-[#f5c542] to-[#c48b23] text-[#1f1606]'
                        : 'border-[#5c3c1e] bg-gradient-to-b from-[#f0ca7d] to-[#c99646] text-[#291a08]'
                      : 'border-slate-800 bg-gradient-to-b from-slate-600 to-slate-700 text-slate-100'
                  }`}
                >
                  <span className="font-fantasy text-xs lg:text-sm font-extrabold whitespace-nowrap">
                    {island.name}
                  </span>
                </div>
                <div
                  className={`-mt-0.5 rounded-b border border-t-0 px-3 py-0.5 font-pixel text-[10px] ${
                    unlocked
                      ? 'border-[#5c3c1e] bg-[#4a2e16] text-amber-200'
                      : 'border-slate-900 bg-slate-800 text-slate-300'
                  }`}
                >
                  Lv. {island.unlockPlayerLevel}
                  {unlocked && ` • Đảo ${st.level}`}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Mobile / Small Tablet Scrollable Grid (< md) */}
      <div className="relative z-10 flex-1 overflow-y-auto px-3 pb-6 pt-2 md:hidden">
        <div className="mb-3 flex items-center justify-between rounded-lg bg-slate-900/70 px-3 py-2 border border-amber-400/50">
          <span className="font-pixel text-[11px] text-amber-100">
            Player Lv.{playerLevel}
          </span>
          <button
            type="button"
            onClick={toggleDevPreviewMode}
            className={`rounded border px-2 py-1 font-pixel text-[10px] ${
              devPreviewMode
                ? 'border-emerald-400 bg-emerald-900 text-emerald-200'
                : 'border-amber-400 bg-slate-800 text-amber-200'
            }`}
          >
            DEV: {devPreviewMode ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {ISLANDS_CONFIG.map((island) => {
            const unlocked = isIslandUnlocked(island.id);
            const isCurrent = island.id === currentIslandId;
            const st = islandStates[island.id];

            return (
              <button
                key={island.id}
                type="button"
                onClick={() => handleSelectIsland(island.id)}
                className={`relative flex flex-col items-center rounded-xl border-2 p-2 transition-all cursor-pointer ${
                  isCurrent
                    ? 'border-yellow-300 bg-slate-900/75 shadow-[0_0_15px_rgba(253,224,71,0.4)]'
                    : unlocked
                      ? 'border-[#d9a441] bg-slate-900/55'
                      : 'border-slate-500 bg-slate-800/70 grayscale-[45%]'
                }`}
              >
                <div className="relative h-24 w-32">
                  <img
                    src={islandUrls[island.id]}
                    alt={island.name}
                    className="h-full w-full object-contain"
                    style={{ imageRendering: 'pixelated' }}
                  />
                  {!unlocked && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="rounded-lg bg-slate-900/85 p-1.5 border border-slate-300">
                        <Lock className="h-4 w-4 text-slate-100" />
                      </div>
                    </div>
                  )}
                </div>
                <span className="mt-1 font-fantasy text-xs font-bold text-amber-100 text-center">
                  {island.name}
                </span>
                <span className="font-pixel text-[10px] text-amber-300">
                  Lv.{island.unlockPlayerLevel} • Đảo {st.level}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
