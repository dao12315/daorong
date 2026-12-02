import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Layers,
  Pause,
  Play,
  Plus,
  SkipBack,
  SkipForward,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import { getPlaybackFrames, STANDARD_ANIMATIONS } from '../../runtime/AnimationFallback';
import type {
  AnimationCategory,
  AnimationClip,
  AssetRecord,
  FrameEvent,
  SpriteFrameRef,
} from '../../runtime/types';
import { useStudioStore } from '../store/useStudioStore';
import { buildFrameRefsFromIndices } from '../utils/assetUtils';

const EVENT_TYPES: FrameEvent['type'][] = ['sound', 'particle', 'callback', 'state_hint'];

function FrameThumbnail({
  frame,
  asset,
  size = 44,
}: {
  frame: SpriteFrameRef;
  asset: AssetRecord | undefined;
  size?: number;
}) {
  if (!asset) {
    return (
      <div
        style={{ width: size, height: size }}
        className="flex items-center justify-center bg-slate-900 text-[10px] text-slate-500"
      >
        ?
      </div>
    );
  }
  const scale = size / Math.max(frame.width, frame.height);
  return (
    <div
      style={{
        width: size,
        height: size,
        backgroundImage: `url(${asset.src})`,
        backgroundRepeat: 'no-repeat',
        backgroundSize: `${asset.width * scale}px ${asset.height * scale}px`,
        backgroundPosition: `-${frame.x * scale}px -${frame.y * scale}px`,
        imageRendering: 'pixelated',
      }}
    />
  );
}

export function AnimationEditorView() {
  const { speciesList, selectedSpeciesId, assets, updateSpecies } = useStudioStore();

  const selectedSpecies = useMemo(
    () => speciesList.find((s) => s.id === selectedSpeciesId) ?? speciesList[0] ?? null,
    [speciesList, selectedSpeciesId]
  );

  const [selectedClipId, setSelectedClipId] = useState<string | null>(
    selectedSpecies?.animations[0]?.id ?? null
  );
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentOrderIdx, setCurrentOrderIdx] = useState(0);
  const [selectedFrameIdx, setSelectedFrameIdx] = useState(0);
  const [onionSkin, setOnionSkin] = useState(false);
  const [zoom, setZoom] = useState(1.5);

  // Add Animation modal/inline
  const [showAddAnim, setShowAddAnim] = useState(false);
  const [presetKey, setPresetKey] = useState<string>('idle');

  // Add Frame picker
  const [showAddFrame, setShowAddFrame] = useState(false);

  // New Frame Event form
  const [newEventType, setNewEventType] = useState<FrameEvent['type']>('particle');
  const [newEventPayload, setNewEventPayload] = useState('');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const [imageLoadTick, setImageLoadTick] = useState(0);

  const activeClip: AnimationClip | null = useMemo(() => {
    if (!selectedSpecies) return null;
    return (
      selectedSpecies.animations.find((a) => a.id === selectedClipId) ??
      selectedSpecies.animations[0] ??
      null
    );
  }, [selectedSpecies, selectedClipId]);

  const playbackFrames = useMemo(
    () => (activeClip ? getPlaybackFrames(activeClip) : []),
    [activeClip]
  );

  // Preload asset images for canvas preview
  useEffect(() => {
    for (const asset of assets) {
      if (imageCacheRef.current.has(asset.src)) continue;
      const img = new Image();
      img.onload = () => setImageLoadTick((t) => t + 1);
      img.src = asset.src;
      imageCacheRef.current.set(asset.src, img);
    }
  }, [assets]);

  // Playback loop
  useEffect(() => {
    if (!isPlaying || !activeClip || playbackFrames.length === 0) return;

    const safeIdx = currentOrderIdx % playbackFrames.length;
    const frameDur = playbackFrames[safeIdx]?.durationMs ?? 80;

    const timer = window.setTimeout(() => {
      setCurrentOrderIdx((prev) => {
        const next = prev + 1;
        if (next >= playbackFrames.length) {
          if (activeClip.loop) return 0;
          setIsPlaying(false);
          return playbackFrames.length - 1;
        }
        return next;
      });
    }, frameDur);

    return () => window.clearTimeout(timer);
  }, [isPlaying, activeClip, playbackFrames, currentOrderIdx]);

  // Draw current frame (+ optional onion skin) onto Preview Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;

    if (!activeClip || playbackFrames.length === 0) return;

    const safeOrderIdx = currentOrderIdx % playbackFrames.length;
    const currentItem = playbackFrames[safeOrderIdx];
    const prevItem =
      safeOrderIdx > 0
        ? playbackFrames[safeOrderIdx - 1]
        : activeClip.loop
          ? playbackFrames[playbackFrames.length - 1]
          : null;

    const drawFrame = (ref: SpriteFrameRef, alpha: number) => {
      const asset = assets.find((a) => a.id === ref.assetId);
      if (!asset) return;
      const img = imageCacheRef.current.get(asset.src);
      if (!img || !img.complete || img.naturalWidth === 0) return;

      const fitScale = Math.min(1, (canvas.width - 16) / ref.width, (canvas.height - 16) / ref.height);
      const effectiveZoom = zoom * fitScale;
      const drawW = Math.round(ref.width * effectiveZoom);
      const drawH = Math.round(ref.height * effectiveZoom);
      const dx = Math.round((canvas.width - drawW) / 2);
      const dy = Math.round((canvas.height - drawH) / 2);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, ref.x, ref.y, ref.width, ref.height, dx, dy, drawW, drawH);
      ctx.restore();
    };

    if (onionSkin && prevItem && prevItem !== currentItem) {
      drawFrame(prevItem.frame, 0.28);
    }
    drawFrame(currentItem.frame, 1);
  }, [activeClip, playbackFrames, currentOrderIdx, onionSkin, zoom, assets, imageLoadTick]);

  const updateActiveClip = (patch: Partial<AnimationClip>) => {
    if (!selectedSpecies || !activeClip) return;
    const nextAnims = selectedSpecies.animations.map((a) =>
      a.id === activeClip.id ? { ...a, ...patch } : a
    );
    void updateSpecies(selectedSpecies.id, { animations: nextAnims });
  };

  const handleCreateClipFromPreset = () => {
    if (!selectedSpecies) return;
    const preset = STANDARD_ANIMATIONS.find((p) => p.key === presetKey);
    const defaultAsset =
      assets.find((a) => a.id === selectedSpecies.spriteSheetAssetId) ??
      assets.find((a) => a.speciesId === selectedSpecies.id) ??
      assets[0];

    const initialFrames = defaultAsset
      ? buildFrameRefsFromIndices(defaultAsset, [0])
      : [];

    const newClip: AnimationClip = {
      id: `anim_${Date.now().toString(36)}`,
      name: preset?.key ?? presetKey,
      displayName: preset?.displayName ?? presetKey,
      category: preset?.category ?? 'custom',
      assetId: defaultAsset?.id ?? '',
      frames: initialFrames,
      fps: 12,
      loop: true,
      reverse: false,
      playbackSpeed: 1,
      events: [],
    };

    void updateSpecies(selectedSpecies.id, {
      animations: [...selectedSpecies.animations, newClip],
    });
    setSelectedClipId(newClip.id);
    setCurrentOrderIdx(0);
    setSelectedFrameIdx(0);
    setShowAddAnim(false);
  };

  const handleDeleteClip = (clipId: string) => {
    if (!selectedSpecies) return;
    const nextAnims = selectedSpecies.animations.filter((a) => a.id !== clipId);
    void updateSpecies(selectedSpecies.id, { animations: nextAnims });
    if (selectedClipId === clipId) {
      setSelectedClipId(nextAnims[0]?.id ?? null);
    }
  };

  const handleMoveFrame = (idx: number, dir: -1 | 1) => {
    if (!activeClip) return;
    const target = idx + dir;
    if (target < 0 || target >= activeClip.frames.length) return;
    const nextFrames = [...activeClip.frames];
    const [moved] = nextFrames.splice(idx, 1);
    nextFrames.splice(target, 0, moved);
    updateActiveClip({ frames: nextFrames });
    setSelectedFrameIdx(target);
    setCurrentOrderIdx(target);
  };

  const handleRemoveFrame = (idx: number) => {
    if (!activeClip) return;
    const nextFrames = activeClip.frames.filter((_, i) => i !== idx);
    updateActiveClip({ frames: nextFrames });
    setSelectedFrameIdx(Math.max(0, Math.min(idx, nextFrames.length - 1)));
    setCurrentOrderIdx(0);
  };

  const handleAddFrameIndex = (asset: AssetRecord, sheetIndex: number) => {
    if (!activeClip) return;
    const [newRef] = buildFrameRefsFromIndices(asset, [sheetIndex]);
    if (!newRef) return;
    updateActiveClip({ frames: [...activeClip.frames, newRef] });
  };

  const handleAddFrameEvent = () => {
    if (!activeClip || !newEventPayload.trim()) return;
    const ev: FrameEvent = {
      id: `ev_${Date.now().toString(36)}`,
      frameOrderIndex: selectedFrameIdx,
      type: newEventType,
      payload: newEventPayload.trim(),
    };
    updateActiveClip({ events: [...activeClip.events, ev] });
    setNewEventPayload('');
  };

  const handleDeleteFrameEvent = (evId: string) => {
    if (!activeClip) return;
    updateActiveClip({ events: activeClip.events.filter((e) => e.id !== evId) });
  };

  if (!selectedSpecies) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-slate-400">
        Vui lòng tạo hoặc chọn một loài rồng trong Dragon Library trước.
      </div>
    );
  }

  const activeFrameEvents = activeClip
    ? activeClip.events.filter(
        (e) => e.frameOrderIndex === (currentOrderIdx % Math.max(1, playbackFrames.length))
      )
    : [];
  const selectedFrameRef = activeClip?.frames[selectedFrameIdx] ?? null;
  const selectedFrameEvents = activeClip
    ? activeClip.events.filter((e) => e.frameOrderIndex === selectedFrameIdx)
    : [];

  const primaryAsset =
    assets.find((a) => a.id === (activeClip?.assetId || selectedSpecies.spriteSheetAssetId)) ??
    assets[0];

  return (
    <div className="flex h-full flex-col gap-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-slate-100">Module 3: Animation Editor</h2>
          <p className="text-xs text-slate-400">
            Loài đang sửa: <strong className="text-amber-300">{selectedSpecies.name}</strong> — Preview thời gian thực, Onion Skin, Timeline &amp; Frame Events.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddAnim((v) => !v)}
          className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Thêm Animation</span>
        </button>
      </div>

      {/* Quick Create Animation Bar */}
      {showAddAnim && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-500/35 bg-slate-900 p-3 text-xs">
          <span className="text-slate-300 font-medium">Chọn Animation chuẩn:</span>
          <select
            value={presetKey}
            onChange={(e) => setPresetKey(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
          >
            {STANDARD_ANIMATIONS.map((p) => (
              <option key={p.key} value={p.key}>
                [{p.category.toUpperCase()}] {p.displayName} ({p.key})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleCreateClipFromPreset}
            className="rounded-lg bg-emerald-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer"
          >
            Tạo Clip
          </button>
          <button
            type="button"
            onClick={() => setShowAddAnim(false)}
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-slate-300 hover:bg-slate-800 cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Main 3-Column Editor */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-12">
        {/* Left: Animation List */}
        <div className="lg:col-span-3 space-y-1.5 overflow-y-auto rounded-xl border border-slate-800 bg-slate-900/70 p-2.5">
          <div className="px-1 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Animation Clips ({selectedSpecies.animations.length})
          </div>
          {selectedSpecies.animations.length === 0 ? (
            <div className="p-3 text-center text-xs text-slate-500">Chưa có animation nào.</div>
          ) : (
            selectedSpecies.animations.map((clip) => {
              const isSelected = clip.id === activeClip?.id;
              return (
                <div
                  key={clip.id}
                  onClick={() => {
                    setSelectedClipId(clip.id);
                    setCurrentOrderIdx(0);
                    setSelectedFrameIdx(0);
                  }}
                  className={`flex items-center justify-between rounded-lg border px-2.5 py-2 text-xs cursor-pointer ${
                    isSelected
                      ? 'border-amber-500/70 bg-amber-500/15 text-amber-200'
                      : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{clip.displayName}</div>
                    <div className="font-mono text-[10px] text-slate-400">
                      {clip.name} • {clip.frames.length}f • {clip.fps}fps
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteClip(clip.id);
                    }}
                    className="rounded p-1 text-slate-500 hover:bg-red-950/60 hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Center: Preview Canvas & Frame Timeline */}
        <div className="lg:col-span-5 flex flex-col gap-3 min-h-0">
          {/* Preview Canvas Box */}
          <div className="flex flex-col rounded-xl border border-slate-800 bg-slate-900/80 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setCurrentOrderIdx((i) => Math.max(0, i - 1));
                  }}
                  className="rounded border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700 cursor-pointer"
                >
                  <SkipBack className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="flex items-center gap-1 rounded bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{isPlaying ? 'Pause' : 'Play'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setCurrentOrderIdx((i) =>
                      playbackFrames.length ? (i + 1) % playbackFrames.length : 0
                    );
                  }}
                  className="rounded border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700 cursor-pointer"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOnionSkin((o) => !o)}
                  className={`flex items-center gap-1 rounded border px-2 py-1 text-[11px] cursor-pointer ${
                    onionSkin
                      ? 'border-purple-400/60 bg-purple-500/20 text-purple-200'
                      : 'border-slate-700 bg-slate-800 text-slate-400'
                  }`}
                >
                  <Layers className="h-3 w-3" />
                  <span>Onion Skin</span>
                </button>
                <select
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="rounded border border-slate-700 bg-slate-800 px-2 py-1 font-mono text-[11px] text-slate-200"
                >
                  <option value={1}>1x</option>
                  <option value={1.5}>1.5x</option>
                  <option value={2}>2x</option>
                  <option value={3}>3x</option>
                </select>
              </div>
            </div>

            <div
              className="relative flex items-center justify-center overflow-hidden rounded-lg border border-slate-800"
              style={{
                height: 270,
                backgroundImage:
                  'repeating-conic-gradient(#1e293b 0% 25%, #0f172a 0% 50%)',
                backgroundSize: '16px 16px',
              }}
            >
              <canvas
                ref={canvasRef}
                width={380}
                height={260}
                style={{ imageRendering: 'pixelated' }}
              />

              {activeClip && (
                <div className="absolute bottom-2 left-2 rounded bg-black/75 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                  Frame {playbackFrames.length ? (currentOrderIdx % playbackFrames.length) + 1 : 0}/
                  {playbackFrames.length}
                </div>
              )}

              {activeFrameEvents.length > 0 && (
                <div className="absolute top-2 right-2 flex items-center gap-1 rounded bg-amber-500/90 px-2 py-0.5 text-[10px] font-bold text-slate-950">
                  <Zap className="h-3 w-3" />
                  <span>{activeFrameEvents.map((e) => `${e.type}:${e.payload}`).join(', ')}</span>
                </div>
              )}
            </div>
          </div>

          {/* Frame Timeline */}
          <div className="flex flex-1 flex-col rounded-xl border border-slate-800 bg-slate-900/80 p-3 min-h-[160px]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-200">
                Frame Timeline ({activeClip?.frames.length ?? 0} frames)
              </span>
              {activeClip && primaryAsset && (
                <button
                  type="button"
                  onClick={() => setShowAddFrame((v) => !v)}
                  className="flex items-center gap-1 rounded border border-sky-500/40 bg-sky-500/15 px-2 py-1 text-[11px] text-sky-300 hover:bg-sky-500/25 cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                  <span>Thêm Frame</span>
                </button>
              )}
            </div>

            {showAddFrame && primaryAsset && (
              <div className="mb-2 flex flex-wrap gap-1 max-h-28 overflow-y-auto rounded-lg border border-slate-700 bg-slate-950 p-2">
                {Array.from({ length: primaryAsset.totalFrames }, (_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleAddFrameIndex(primaryAsset, idx)}
                    className="rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-[10px] text-slate-200 hover:border-amber-400 hover:text-amber-300 cursor-pointer"
                  >
                    +{idx}
                  </button>
                ))}
              </div>
            )}

            <div className="flex gap-2 overflow-x-auto pb-2">
              {!activeClip || activeClip.frames.length === 0 ? (
                <div className="text-xs text-slate-500">Không có frame nào trong clip.</div>
              ) : (
                activeClip.frames.map((frame, idx) => {
                  const asset = assets.find((a) => a.id === frame.assetId);
                  const isCurrent = idx === selectedFrameIdx;
                  const hasEv = activeClip.events.some((e) => e.frameOrderIndex === idx);

                  return (
                    <div
                      key={`${frame.sheetIndex}-${idx}`}
                      onClick={() => {
                        setIsPlaying(false);
                        setSelectedFrameIdx(idx);
                        setCurrentOrderIdx(idx);
                      }}
                      className={`shrink-0 rounded-lg border p-1.5 cursor-pointer transition-colors ${
                        isCurrent
                          ? 'border-amber-400 bg-amber-500/15'
                          : 'border-slate-700 bg-slate-950/70 hover:border-slate-500'
                      }`}
                    >
                      <div className="relative">
                        <FrameThumbnail frame={frame} asset={asset} size={46} />
                        {hasEv && (
                          <span
                            title="Có Frame Event"
                            className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-amber-400"
                          />
                        )}
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-1 font-mono text-[9px] text-slate-400">
                        <span>#{frame.sheetIndex}</span>
                        {frame.durationMs && (
                          <span className="text-sky-300">{frame.durationMs}ms</span>
                        )}
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-0.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMoveFrame(idx, -1);
                          }}
                          className="rounded p-0.5 text-slate-400 hover:bg-slate-800 cursor-pointer"
                        >
                          <ChevronLeft className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveFrame(idx);
                          }}
                          className="rounded p-0.5 text-slate-400 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="h-2.5 w-2.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMoveFrame(idx, 1);
                          }}
                          className="rounded p-0.5 text-slate-400 hover:bg-slate-800 cursor-pointer"
                        >
                          <ChevronRight className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right: Animation Properties & Frame Events */}
        <div className="lg:col-span-4 space-y-4 overflow-y-auto rounded-xl border border-slate-800 bg-slate-900/80 p-3.5">
          {!activeClip ? (
            <div className="text-xs text-slate-500">Chọn một Animation Clip để chỉnh thuộc tính.</div>
          ) : (
            <>
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Thuộc tính Animation
                </h3>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Tên hiển thị</label>
                    <input
                      type="text"
                      value={activeClip.displayName}
                      onChange={(e) => updateActiveClip({ displayName: e.target.value })}
                      className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Key</label>
                    <input
                      type="text"
                      value={activeClip.name}
                      onChange={(e) => updateActiveClip({ name: e.target.value })}
                      className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 font-mono text-xs text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Nhóm</label>
                    <select
                      value={activeClip.category}
                      onChange={(e) =>
                        updateActiveClip({ category: e.target.value as AnimationCategory })
                      }
                      className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100"
                    >
                      {['basic', 'locomotion', 'living', 'emotion', 'interaction', 'skill', 'custom'].map(
                        (c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">
                      Fallback khi thiếu
                    </label>
                    <select
                      value={activeClip.fallbackAnimationId ?? ''}
                      onChange={(e) =>
                        updateActiveClip({ fallbackAnimationId: e.target.value || undefined })
                      }
                      className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100"
                    >
                      <option value="">Tự động (idle / walking)</option>
                      {selectedSpecies.animations
                        .filter((a) => a.id !== activeClip.id)
                        .map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.displayName}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                {/* FPS & Speed */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">
                      FPS: <span className="font-mono text-amber-300">{activeClip.fps}</span>
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={60}
                      value={activeClip.fps}
                      onChange={(e) => updateActiveClip({ fps: Number(e.target.value) })}
                      className="w-full accent-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">
                      Speed:{' '}
                      <span className="font-mono text-sky-300">{activeClip.playbackSpeed}x</span>
                    </label>
                    <input
                      type="range"
                      min={0.25}
                      max={3}
                      step={0.25}
                      value={activeClip.playbackSpeed}
                      onChange={(e) =>
                        updateActiveClip({ playbackSpeed: Number(e.target.value) })
                      }
                      className="w-full accent-sky-500"
                    />
                  </div>
                </div>

                {/* Loop & Reverse */}
                <div className="flex items-center gap-4 pt-1">
                  <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeClip.loop}
                      onChange={(e) => updateActiveClip({ loop: e.target.checked })}
                      className="accent-amber-500"
                    />
                    <span>Loop</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeClip.reverse}
                      onChange={(e) => updateActiveClip({ reverse: e.target.checked })}
                      className="accent-amber-500"
                    />
                    <span>Reverse (Phát ngược)</span>
                  </label>
                </div>
              </div>

              {/* Selected Frame Duration & Events */}
              <div className="border-t border-slate-800 pt-3 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Frame #{selectedFrameIdx + 1} (Sheet #{selectedFrameRef?.sheetIndex ?? '-'})
                  </h3>
                </div>

                {selectedFrameRef && (
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">
                      Frame Duration Override (ms, để trống = theo FPS)
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={5000}
                      placeholder="Auto"
                      value={selectedFrameRef.durationMs ?? ''}
                      onChange={(e) => {
                        const val = e.target.value ? Number(e.target.value) : undefined;
                        const nextFrames = activeClip.frames.map((f, idx) =>
                          idx === selectedFrameIdx ? { ...f, durationMs: val } : f
                        );
                        updateActiveClip({ frames: nextFrames });
                      }}
                      className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
                    />
                  </div>
                )}

                {/* Frame Events */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Frame Events ({selectedFrameEvents.length})</span>
                  </div>

                  <div className="flex gap-1.5">
                    <select
                      value={newEventType}
                      onChange={(e) => setNewEventType(e.target.value as FrameEvent['type'])}
                      className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-200"
                    >
                      {EVENT_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={newEventPayload}
                      onChange={(e) => setNewEventPayload(e.target.value)}
                      placeholder="vd: flap_sfx, ember_burst"
                      className="flex-1 min-w-0 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={handleAddFrameEvent}
                      className="rounded bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  <div className="space-y-1">
                    {selectedFrameEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex items-center justify-between rounded border border-slate-800 bg-slate-950 px-2 py-1 text-[11px]"
                      >
                        <span>
                          <strong className="text-amber-300">{ev.type}</strong>: {ev.payload}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteFrameEvent(ev.id)}
                          className="text-slate-500 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
