import { useMemo, useState } from 'react';
import { Compass, MapPin, ShieldBan } from 'lucide-react';
import { GRID_SIZE, ISLANDS_CONFIG, type IslandId } from '../../config/islands.config';
import type { MovementConfig } from '../../runtime/types';
import { useStudioStore } from '../store/useStudioStore';

export function MovementEditorView() {
  const {
    speciesList,
    selectedSpeciesId,
    islandConfigs,
    updateSpecies,
    updateIslandConfig,
  } = useStudioStore();

  const [selectedIslandId, setSelectedIslandId] = useState<IslandId>('dragon_haven');

  const selectedSpecies = useMemo(
    () => speciesList.find((s) => s.id === selectedSpeciesId) ?? speciesList[0] ?? null,
    [speciesList, selectedSpeciesId]
  );

  const islandConfig = islandConfigs[selectedIslandId];

  const updateMovement = (patch: Partial<MovementConfig>) => {
    if (!selectedSpecies) return;
    void updateSpecies(selectedSpecies.id, {
      movement: { ...selectedSpecies.movement, ...patch },
    });
  };

  const toggleBlockedTile = (gx: number, gy: number) => {
    if (!islandConfig) return;
    const exists = islandConfig.blockedTiles.some(
      (b) => b.gridX === gx && b.gridY === gy
    );
    const nextBlocked = exists
      ? islandConfig.blockedTiles.filter((b) => !(b.gridX === gx && b.gridY === gy))
      : [...islandConfig.blockedTiles, { gridX: gx, gridY: gy, label: 'Obstacle' }];
    void updateIslandConfig(selectedIslandId, { blockedTiles: nextBlocked });
  };

  return (
    <div className="flex h-full flex-col gap-4">
      <div>
        <h2 className="text-xl font-bold text-slate-100">Module 5: Movement Editor</h2>
        <p className="text-xs text-slate-400">
          Cấu hình tốc độ di chuyển của loài (Grid space) &amp; thiết lập vùng di chuyển / vật cản cho từng hòn đảo trong 9 đảo.
        </p>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Species Movement Parameters */}
        <div className="lg:col-span-5 space-y-3 rounded-xl border border-slate-800 bg-slate-900/80 p-4 overflow-y-auto">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
            <Compass className="h-4 w-4" />
            <span>Thông số di chuyển ({selectedSpecies?.name ?? 'N/A'})</span>
          </div>

          {selectedSpecies && (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Walk Speed (tile/s)</label>
                  <input
                    type="number"
                    step={0.05}
                    min={0.1}
                    max={10}
                    value={selectedSpecies.movement.walkSpeed}
                    onChange={(e) => updateMovement({ walkSpeed: Number(e.target.value) })}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Run Speed (tile/s)</label>
                  <input
                    type="number"
                    step={0.05}
                    min={0.1}
                    max={12}
                    value={selectedSpecies.movement.runSpeed}
                    onChange={(e) => updateMovement({ runSpeed: Number(e.target.value) })}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Fly Speed (tile/s)</label>
                  <input
                    type="number"
                    step={0.05}
                    min={0.1}
                    max={15}
                    value={selectedSpecies.movement.flySpeed}
                    onChange={(e) => updateMovement({ flySpeed: Number(e.target.value) })}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Gia tốc (Accel)</label>
                  <input
                    type="number"
                    step={0.5}
                    min={0.5}
                    max={20}
                    value={selectedSpecies.movement.acceleration}
                    onChange={(e) => updateMovement({ acceleration: Number(e.target.value) })}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Giảm tốc (Decel)</label>
                  <input
                    type="number"
                    step={0.5}
                    min={0.5}
                    max={20}
                    value={selectedSpecies.movement.deceleration}
                    onChange={(e) => updateMovement({ deceleration: Number(e.target.value) })}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Wander Radius</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={selectedSpecies.movement.wanderRadius}
                    onChange={(e) => updateMovement({ wanderRadius: Number(e.target.value) })}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Min Pause (s)</label>
                  <input
                    type="number"
                    step={0.5}
                    min={0.2}
                    value={selectedSpecies.movement.minPauseSec}
                    onChange={(e) => updateMovement({ minPauseSec: Number(e.target.value) })}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Max Pause (s)</label>
                  <input
                    type="number"
                    step={0.5}
                    min={0.5}
                    value={selectedSpecies.movement.maxPauseSec}
                    onChange={(e) => updateMovement({ maxPauseSec: Number(e.target.value) })}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Sprite Scale</label>
                  <input
                    type="number"
                    step={0.05}
                    min={0.1}
                    max={3}
                    value={selectedSpecies.movement.spriteScale}
                    onChange={(e) => updateMovement({ spriteScale: Number(e.target.value) })}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Anchor Origin Y</label>
                  <input
                    type="number"
                    step={0.02}
                    min={0.2}
                    max={1}
                    value={selectedSpecies.movement.originY}
                    onChange={(e) => updateMovement({ originY: Number(e.target.value) })}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <label className="flex items-center gap-2 text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedSpecies.movement.canFly}
                    onChange={(e) => updateMovement({ canFly: e.target.checked })}
                    className="accent-amber-500"
                  />
                  <span>Cho phép bay (Can Fly)</span>
                </label>
                <label className="flex items-center gap-2 text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedSpecies.movement.avoidObstacles}
                    onChange={(e) => updateMovement({ avoidObstacles: e.target.checked })}
                    className="accent-amber-500"
                  />
                  <span>Tự tránh vật cản &amp; ranh giới đảo</span>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Right: Per-Island Movement Area & Obstacle Map */}
        <div className="lg:col-span-7 flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-4 overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
              <MapPin className="h-4 w-4" />
              <span>Vùng di chuyển &amp; Vật cản theo Đảo (18×18)</span>
            </div>

            <select
              value={selectedIslandId}
              onChange={(e) => setSelectedIslandId(e.target.value as IslandId)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100"
            >
              {ISLANDS_CONFIG.map((isl) => (
                <option key={isl.id} value={isl.id}>
                  #{isl.order} {isl.name}
                </option>
              ))}
            </select>
          </div>

          {islandConfig && (
            <>
              <div className="grid grid-cols-4 gap-2 text-xs">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Min X</label>
                  <input
                    type="number"
                    min={0}
                    max={GRID_SIZE - 1}
                    value={islandConfig.walkableMinX}
                    onChange={(e) =>
                      void updateIslandConfig(selectedIslandId, {
                        walkableMinX: Number(e.target.value),
                      })
                    }
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Max X</label>
                  <input
                    type="number"
                    min={0}
                    max={GRID_SIZE - 1}
                    value={islandConfig.walkableMaxX}
                    onChange={(e) =>
                      void updateIslandConfig(selectedIslandId, {
                        walkableMaxX: Number(e.target.value),
                      })
                    }
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Min Y</label>
                  <input
                    type="number"
                    min={0}
                    max={GRID_SIZE - 1}
                    value={islandConfig.walkableMinY}
                    onChange={(e) =>
                      void updateIslandConfig(selectedIslandId, {
                        walkableMinY: Number(e.target.value),
                      })
                    }
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Max Y</label>
                  <input
                    type="number"
                    min={0}
                    max={GRID_SIZE - 1}
                    value={islandConfig.walkableMaxY}
                    onChange={(e) =>
                      void updateIslandConfig(selectedIslandId, {
                        walkableMaxY: Number(e.target.value),
                      })
                    }
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>
                  Click vào ô xanh để đánh dấu/gỡ <strong className="text-amber-300">Vật cản ({islandConfig.blockedTiles.length})</strong>. Vùng đỏ là rìa đảo (công trình/cây cối).
                </span>
                {islandConfig.blockedTiles.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void updateIslandConfig(selectedIslandId, { blockedTiles: [] })}
                    className="flex items-center gap-1 text-red-400 hover:text-red-300 cursor-pointer"
                  >
                    <ShieldBan className="h-3 w-3" />
                    <span>Xóa vật cản</span>
                  </button>
                )}
              </div>

              {/* 18x18 Interactive Grid */}
              <div
                className="grid gap-0.5 self-center rounded-lg border border-slate-800 bg-slate-950 p-2"
                style={{ gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, idx) => {
                  const gx = idx % GRID_SIZE;
                  const gy = Math.floor(idx / GRID_SIZE);
                  const inBox =
                    gx >= islandConfig.walkableMinX &&
                    gx <= islandConfig.walkableMaxX &&
                    gy >= islandConfig.walkableMinY &&
                    gy <= islandConfig.walkableMaxY;
                  const isBlocked = islandConfig.blockedTiles.some(
                    (b) => b.gridX === gx && b.gridY === gy
                  );

                  return (
                    <button
                      key={`${gx}-${gy}`}
                      type="button"
                      title={`(${gx}, ${gy})`}
                      onClick={() => toggleBlockedTile(gx, gy)}
                      className={`h-4 w-4 rounded-[2px] text-[7px] transition-colors cursor-pointer ${
                        isBlocked
                          ? 'bg-amber-500 text-slate-950 font-bold'
                          : inBox
                            ? 'bg-emerald-500/35 hover:bg-emerald-500/60 border border-emerald-500/30'
                            : 'bg-red-500/20 border border-red-500/20'
                      }`}
                    >
                      {isBlocked ? 'X' : ''}
                    </button>
                  );
                })}
              </div>

              {/* Per-Island Dragon Spawns & Behavior Modifiers */}
              <div className="border-t border-slate-800 pt-3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-200">
                    Spawn Rồng trên đảo ({ISLANDS_CONFIG.find((i) => i.id === selectedIslandId)?.name})
                  </span>
                  <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={islandConfig.behaviorModifiers.allowFlying}
                      onChange={(e) =>
                        void updateIslandConfig(selectedIslandId, {
                          behaviorModifiers: {
                            ...islandConfig.behaviorModifiers,
                            allowFlying: e.target.checked,
                          },
                        })
                      }
                      className="accent-emerald-500"
                    />
                    <span>Cho phép bay trên đảo này</span>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {speciesList.map((sp) => {
                    const existing = islandConfig.spawns.find((s) => s.speciesId === sp.id);
                    const count = existing?.count ?? 0;
                    return (
                      <div
                        key={sp.id}
                        className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5"
                      >
                        <span className="text-slate-200">{sp.name}</span>
                        <input
                          type="number"
                          min={0}
                          max={12}
                          value={count}
                          onChange={(e) => {
                            const nextCount = Math.max(0, Math.min(12, Number(e.target.value) || 0));
                            const others = islandConfig.spawns.filter(
                              (s) => s.speciesId !== sp.id
                            );
                            const nextSpawns =
                              nextCount > 0
                                ? [...others, { speciesId: sp.id, count: nextCount }]
                                : others;
                            void updateIslandConfig(selectedIslandId, { spawns: nextSpawns });
                          }}
                          className="w-12 rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-xs text-amber-300"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
