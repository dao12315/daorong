import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { Activity, Bot, Plus, RefreshCw, Shield, Trash2 } from 'lucide-react';
import {
  GRID_SIZE,
  ISLANDS_BY_ID,
  ISLANDS_CONFIG,
  TILE_HEIGHT,
  TILE_WIDTH,
  type IslandId,
} from '../../config/islands.config';
import { IsoMath } from '../../game/iso/IsoMath';
import { IslandGrid } from '../../game/iso/IslandGrid';
import type { DragonInstance, DragonInstanceSnapshot } from '../../runtime/DragonInstance';
import { DragonRuntime } from '../../runtime/DragonRuntime';
import { useStudioStore } from '../store/useStudioStore';

export function DragonSimulatorView() {
  const { speciesList, assets, islandConfigs, selectedSpeciesId } = useStudioStore();

  const containerRef = useRef<HTMLDivElement>(null);
  const runtimeRef = useRef<DragonRuntime | null>(null);
  const sceneRef = useRef<Phaser.Scene | null>(null);
  const simSpeedRef = useRef(1);

  const [simIslandId, setSimIslandId] = useState<IslandId>('dragon_haven');
  const [spawnSpeciesId, setSpawnSpeciesId] = useState<string>(
    selectedSpeciesId ?? speciesList[0]?.id ?? 'fire-dragon'
  );
  const [simSpeed, setSimSpeed] = useState(1);
  const [aiEnabled, setAiEnabled] = useState(true);
  const [collisionEnabled, setCollisionEnabled] = useState(true);
  const [fps, setFps] = useState(60);
  const [snapshots, setSnapshots] = useState<DragonInstanceSnapshot[]>([]);
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);

  useEffect(() => {
    simSpeedRef.current = simSpeed;
  }, [simSpeed]);

  useEffect(() => {
    if (runtimeRef.current) {
      runtimeRef.current.setAiEnabled(aiEnabled);
    }
  }, [aiEnabled]);

  useEffect(() => {
    if (runtimeRef.current) {
      runtimeRef.current.enableCollision = collisionEnabled;
    }
  }, [collisionEnabled]);

  // Boot dedicated Phaser Simulator scene using shared DragonRuntime
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let destroyed = false;

    class SimulatorScene extends Phaser.Scene {
      private gridGraphics!: Phaser.GameObjects.Graphics;
      private entityLayer!: Phaser.GameObjects.Container;
      private runtime!: DragonRuntime;
      private grid!: IslandGrid;
      private uiSyncTimer = 0;

      constructor() {
        super({ key: 'SimulatorScene' });
      }

      public preload() {
        if (!this.textures.exists('fire_dragon_sheet')) {
          this.load.spritesheet('fire_dragon_sheet', '/assets/dragons/fire_dragon_sheet.png', {
            frameWidth: 160,
            frameHeight: 160,
          });
        }
      }

      public create() {
        if (destroyed) return;
        sceneRef.current = this;
        const cfg = ISLANDS_BY_ID[simIslandId] ?? ISLANDS_BY_ID.dragon_haven;
        this.grid = new IslandGrid(cfg, islandConfigs[simIslandId]);

        this.gridGraphics = this.add.graphics().setDepth(10);
        this.entityLayer = this.add.container(0, 0).setDepth(100);
        this.drawIsoGrid();

        const center = IsoMath.gridToWorld((GRID_SIZE - 1) / 2, (GRID_SIZE - 1) / 2);
        this.cameras.main.centerOn(center.worldX, center.worldY);
        this.cameras.main.setZoom(0.68);

        this.runtime = new DragonRuntime(this, this.entityLayer, this.grid);
        this.runtime.aiEnabled = aiEnabled;
        this.runtime.enableCollision = collisionEnabled;
        runtimeRef.current = this.runtime;

        void this.runtime.registerAndLoad(speciesList, assets).then(() => {
          if (destroyed) return;
          const firstSp = speciesList[0]?.id;
          if (firstSp) {
            const inst = this.runtime.spawn({
              speciesId: firstSp,
              islandId: simIslandId,
              draggable: true,
              onSelect: (picked: DragonInstance) => setSelectedInstanceId(picked.instanceId),
            });
            if (inst) setSelectedInstanceId(inst.instanceId);
          }
          setSnapshots(this.runtime.getSnapshots());
        });
      }

      private drawIsoGrid() {
        this.gridGraphics.clear();
        const hw = TILE_WIDTH / 2;
        const hh = TILE_HEIGHT / 2;

        for (const tile of this.grid.getAllTiles()) {
          const { worldX, worldY } = IsoMath.gridToWorld(tile.gridX, tile.gridY);
          const isWalkable = tile.zone === 'WALKABLE_GROUND';
          this.gridGraphics.fillStyle(isWalkable ? 0x10b981 : 0xef4444, isWalkable ? 0.22 : 0.14);
          this.gridGraphics.lineStyle(1, isWalkable ? 0x34d399 : 0x64748b, 0.35);

          this.gridGraphics.beginPath();
          this.gridGraphics.moveTo(worldX, worldY - hh);
          this.gridGraphics.lineTo(worldX + hw, worldY);
          this.gridGraphics.lineTo(worldX, worldY + hh);
          this.gridGraphics.lineTo(worldX - hw, worldY);
          this.gridGraphics.closePath();
          this.gridGraphics.fillPath();
          this.gridGraphics.strokePath();
        }
      }

      public update(time: number, delta: number) {
        if (!this.runtime) return;
        const scaledDelta = delta * simSpeedRef.current;
        this.runtime.update(time, scaledDelta);
        this.entityLayer.sort('depth');

        this.uiSyncTimer += delta;
        if (this.uiSyncTimer >= 160) {
          this.uiSyncTimer = 0;
          setFps(Math.round(this.game.loop.actualFps));
          setSnapshots(this.runtime.getSnapshots());
        }
      }
    }

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: el,
      width: el.clientWidth || 720,
      height: el.clientHeight || 440,
      backgroundColor: '#090d16',
      pixelArt: true,
      roundPixels: true,
      antialias: false,
      scale: {
        mode: Phaser.Scale.RESIZE,
      },
      scene: [SimulatorScene],
    });

    return () => {
      destroyed = true;
      runtimeRef.current = null;
      sceneRef.current = null;
      game.destroy(true);
    };
  }, [simIslandId]);

  // Sync species/assets updates into running simulator
  useEffect(() => {
    if (runtimeRef.current) {
      void runtimeRef.current.registerAndLoad(speciesList, assets);
    }
  }, [speciesList, assets]);

  const handleSpawn = () => {
    if (!runtimeRef.current) return;
    const inst = runtimeRef.current.spawn({
      speciesId: spawnSpeciesId,
      islandId: simIslandId,
      draggable: true,
      onSelect: (picked) => setSelectedInstanceId(picked.instanceId),
    });
    if (inst) {
      setSelectedInstanceId(inst.instanceId);
      setSnapshots(runtimeRef.current.getSnapshots());
    }
  };

  const selectedInstance =
    runtimeRef.current?.getInstances().find((i) => i.instanceId === selectedInstanceId) ?? null;
  const selectedSnap =
    snapshots.find((s) => s.instanceId === selectedInstanceId) ?? snapshots[0] ?? null;

  return (
    <div className="flex h-full flex-col gap-3">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-slate-100">Module 7: Dragon Simulator</h2>
          <p className="text-xs text-slate-400">
            Môi trường giả lập chạy trực tiếp trên <strong>DragonRuntime</strong> dùng chung với gameplay 9 đảo (kéo thả rồng để di chuyển vị trí).
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs">
          <Activity className="h-3.5 w-3.5 text-emerald-400" />
          <span className="font-mono text-emerald-300">{fps} FPS</span>
          <span className="text-slate-600">|</span>
          <span className="font-mono text-amber-300">{snapshots.length} Dragons</span>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 p-2.5 text-xs">
        <select
          value={simIslandId}
          onChange={(e) => setSimIslandId(e.target.value as IslandId)}
          className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs"
        >
          {ISLANDS_CONFIG.map((isl) => (
            <option key={isl.id} value={isl.id}>
              Đảo: {isl.name}
            </option>
          ))}
        </select>

        <select
          value={spawnSpeciesId}
          onChange={(e) => setSpawnSpeciesId(e.target.value)}
          className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs"
        >
          {speciesList.map((sp) => (
            <option key={sp.id} value={sp.id}>
              Loài: {sp.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={handleSpawn}
          className="flex items-center gap-1 rounded bg-amber-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Spawn Rồng</span>
        </button>

        <div className="flex items-center gap-1.5 ml-auto">
          <span className="text-slate-400">Speed:</span>
          {[0.5, 1, 2, 3].map((spd) => (
            <button
              key={spd}
              type="button"
              onClick={() => setSimSpeed(spd)}
              className={`rounded px-2 py-1 font-mono text-[11px] cursor-pointer ${
                simSpeed === spd
                  ? 'bg-sky-500 text-slate-950 font-bold'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {spd}x
            </button>
          ))}

          <button
            type="button"
            onClick={() => setAiEnabled((v) => !v)}
            className={`flex items-center gap-1 rounded border px-2.5 py-1 text-[11px] cursor-pointer ${
              aiEnabled
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-slate-700 bg-slate-800 text-slate-400'
            }`}
          >
            <Bot className="h-3.5 w-3.5" />
            <span>AI: {aiEnabled ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => setCollisionEnabled((v) => !v)}
            className={`flex items-center gap-1 rounded border px-2.5 py-1 text-[11px] cursor-pointer ${
              collisionEnabled
                ? 'border-purple-500/40 bg-purple-500/15 text-purple-300'
                : 'border-slate-700 bg-slate-800 text-slate-400'
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            <span>Va chạm: {collisionEnabled ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              runtimeRef.current?.clear();
              setSnapshots([]);
            }}
            className="flex items-center gap-1 rounded border border-red-500/30 bg-red-950/40 px-2.5 py-1 text-[11px] text-red-300 hover:bg-red-900/50 cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Main Split: Phaser Canvas + Instance Inspector */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-12">
        <div
          ref={containerRef}
          className="lg:col-span-8 min-h-[380px] overflow-hidden rounded-xl border border-slate-800 bg-slate-950"
        />

        <div className="lg:col-span-4 flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 overflow-y-auto">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Danh sách cá thể ({snapshots.length})
          </div>

          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {snapshots.map((snap) => (
              <div
                key={snap.instanceId}
                onClick={() => setSelectedInstanceId(snap.instanceId)}
                className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs cursor-pointer ${
                  snap.instanceId === selectedSnap?.instanceId
                    ? 'border-amber-500/70 bg-amber-500/15'
                    : 'border-slate-800 bg-slate-950/60'
                }`}
              >
                <div>
                  <span className="font-semibold text-slate-100">{snap.nickname}</span>
                  <span className="ml-2 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                    {snap.stateName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    runtimeRef.current?.despawn(snap.instanceId);
                    setSnapshots(runtimeRef.current?.getSnapshots() ?? []);
                  }}
                  className="text-slate-500 hover:text-red-400 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          {selectedSnap && selectedInstance && (
            <div className="border-t border-slate-800 pt-3 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-300">{selectedSnap.nickname}</span>
                <span className="font-mono text-[11px] text-slate-400">
                  Grid ({selectedSnap.gx}, {selectedSnap.gy}) • AI: {selectedSnap.behaviorAction}
                </span>
              </div>

              {/* Interactive Stat Sliders */}
              {(['hunger', 'energy', 'happiness'] as const).map((statKey) => (
                <div key={statKey}>
                  <div className="flex justify-between text-[11px] mb-0.5">
                    <span className="capitalize text-slate-300">{statKey}</span>
                    <span className="font-mono text-sky-300">
                      {Math.round(selectedSnap.stats[statKey])}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(selectedSnap.stats[statKey])}
                    onChange={(e) => {
                      selectedInstance.stats[statKey] = Number(e.target.value);
                      setSnapshots(runtimeRef.current?.getSnapshots() ?? []);
                    }}
                    className="w-full accent-sky-500"
                  />
                </div>
              ))}

              {/* Quick Interactions */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => selectedInstance.interact('pet')}
                  className="rounded bg-pink-500/20 border border-pink-500/40 px-2.5 py-1 text-[11px] text-pink-200 hover:bg-pink-500/30 cursor-pointer"
                >
                  ♥ Vuốt ve
                </button>
                <button
                  type="button"
                  onClick={() => selectedInstance.interact('feed')}
                  className="rounded bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-1 text-[11px] text-emerald-200 hover:bg-emerald-500/30 cursor-pointer"
                >
                  🍓 Cho ăn
                </button>
                <button
                  type="button"
                  onClick={() => selectedInstance.interact('play')}
                  className="rounded bg-sky-500/20 border border-sky-500/40 px-2.5 py-1 text-[11px] text-sky-200 hover:bg-sky-500/30 cursor-pointer"
                >
                  ★ Chơi đùa
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
