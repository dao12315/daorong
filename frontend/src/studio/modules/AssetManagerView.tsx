import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Film,
  Grid,
  Image as ImageIcon,
  Layers,
  Trash2,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { AnimationCategory, AssetRecord } from '../../runtime/types';
import { useStudioStore } from '../store/useStudioStore';
import { computeGridCut, importImageAssetFile } from '../utils/assetUtils';

const ANIM_CATEGORIES: AnimationCategory[] = [
  'basic',
  'locomotion',
  'living',
  'emotion',
  'interaction',
  'skill',
  'custom',
];

function formatBytes(bytes: number): string {
  if (!bytes) return 'Built-in';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AssetManagerView() {
  const {
    speciesList,
    selectedSpeciesId,
    assets,
    addAssets,
    updateAsset,
    deleteAsset,
    updateSpecies,
    assignAssetFramesToAnimation,
  } = useStudioStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [filterBySpecies, setFilterBySpecies] = useState(false);
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(
    assets[0]?.id ?? null
  );
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Cutter & preview state
  const [zoom, setZoom] = useState<number>(1);
  const [showGrid, setShowGrid] = useState(true);
  const [selectedFrames, setSelectedFrames] = useState<number[]>([]);
  const [rangeStart, setRangeStart] = useState<number>(0);
  const [rangeEnd, setRangeEnd] = useState<number>(0);

  // Assign to animation state
  const [targetAnimId, setTargetAnimId] = useState<string>('__new__');
  const [newAnimName, setNewAnimName] = useState('idle');
  const [newAnimDisplayName, setNewAnimDisplayName] = useState('Idle');
  const [newAnimCategory, setNewAnimCategory] = useState<AnimationCategory>('basic');
  const [newAnimFps, setNewAnimFps] = useState<number>(12);

  const selectedSpecies = useMemo(
    () => speciesList.find((s) => s.id === selectedSpeciesId) ?? speciesList[0] ?? null,
    [speciesList, selectedSpeciesId]
  );

  const visibleAssets = useMemo(() => {
    if (!filterBySpecies || !selectedSpecies) return assets;
    return assets.filter((a) => a.speciesId === selectedSpecies.id);
  }, [assets, filterBySpecies, selectedSpecies]);

  const activeAsset: AssetRecord | null = useMemo(
    () =>
      assets.find((a) => a.id === selectedAssetId) ??
      visibleAssets[0] ??
      assets[0] ??
      null,
    [assets, visibleAssets, selectedAssetId]
  );

  const cutInfo = useMemo(() => {
    if (!activeAsset) return null;
    return computeGridCut(
      activeAsset.width,
      activeAsset.height,
      activeAsset.frameWidth,
      activeAsset.frameHeight
    );
  }, [activeAsset]);

  const handleFilesImport = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const speciesId = selectedSpecies?.id ?? 'unassigned';
    const errors: string[] = [];
    const imported: AssetRecord[] = [];

    for (const file of Array.from(fileList)) {
      try {
        const record = await importImageAssetFile(file, speciesId);
        imported.push(record);
      } catch (err) {
        errors.push(err instanceof Error ? err.message : `Lỗi import "${file.name}"`);
      }
    }

    if (imported.length > 0) {
      await addAssets(imported);
      setSelectedAssetId(imported[0].id);
      setSelectedFrames([]);
      setStatusMessage(`Đã import thành công ${imported.length} tài nguyên.`);
    } else {
      setStatusMessage(null);
    }
    setImportErrors(errors);
  };

  const handleFrameDimensionsChange = (fw: number, fh: number) => {
    if (!activeAsset) return;
    const safeFw = Math.max(1, Math.min(activeAsset.width, Math.floor(fw) || 1));
    const safeFh = Math.max(1, Math.min(activeAsset.height, Math.floor(fh) || 1));
    const cut = computeGridCut(activeAsset.width, activeAsset.height, safeFw, safeFh);
    void updateAsset(activeAsset.id, {
      frameWidth: safeFw,
      frameHeight: safeFh,
      cols: cut.cols,
      rows: cut.rows,
      totalFrames: cut.totalFrames,
      format: cut.totalFrames > 1 ? 'spritesheet' : activeAsset.format,
    });
    setSelectedFrames([]);
  };

  const handleColsRowsChange = (cols: number, rows: number) => {
    if (!activeAsset) return;
    const safeCols = Math.max(1, Math.floor(cols) || 1);
    const safeRows = Math.max(1, Math.floor(rows) || 1);
    const fw = Math.max(1, Math.floor(activeAsset.width / safeCols));
    const fh = Math.max(1, Math.floor(activeAsset.height / safeRows));
    handleFrameDimensionsChange(fw, fh);
  };

  const toggleFrame = (idx: number) => {
    setSelectedFrames((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const selectRange = () => {
    if (!activeAsset) return;
    const start = Math.max(0, Math.min(activeAsset.totalFrames - 1, rangeStart));
    const end = Math.max(0, Math.min(activeAsset.totalFrames - 1, rangeEnd));
    const lo = Math.min(start, end);
    const hi = Math.max(start, end);
    const range: number[] = [];
    for (let i = lo; i <= hi; i++) range.push(i);
    setSelectedFrames(range);
  };

  const handleAssignFrames = async () => {
    if (!selectedSpecies || !activeAsset || selectedFrames.length === 0) return;
    const clip = await assignAssetFramesToAnimation({
      speciesId: selectedSpecies.id,
      assetId: activeAsset.id,
      frameIndices: selectedFrames,
      targetAnimationId: targetAnimId,
      newAnimation:
        targetAnimId === '__new__'
          ? {
              name: newAnimName,
              displayName: newAnimDisplayName,
              category: newAnimCategory,
              fps: newAnimFps,
            }
          : undefined,
    });
    if (clip) {
      setStatusMessage(
        `Đã gắn ${clip.frames.length} frames vào animation "${clip.displayName}" (${selectedSpecies.name}).`
      );
      setImportErrors([]);
    }
  };

  return (
    <div className="flex h-full flex-col gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-100">Module 2: Asset Manager</h2>
          <p className="text-xs text-slate-400">
            Import PNG, WebP, Sprite Sheet (giữ nguyên pixel ratio) — Cắt frame theo hàng/cột &amp; gắn vào animation.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={filterBySpecies}
              onChange={(e) => setFilterBySpecies(e.target.checked)}
              className="accent-amber-500"
            />
            <span>Chỉ hiện loài đang chọn</span>
          </label>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            <span>Import Ảnh / Sheet</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".png,.webp,image/png,image/webp"
            multiple
            className="hidden"
            onChange={(e) => {
              void handleFilesImport(e.target.files);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      {/* Drag & Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingOver(true);
        }}
        onDragLeave={() => setIsDraggingOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDraggingOver(false);
          void handleFilesImport(e.dataTransfer.files);
        }}
        className={`flex items-center justify-between rounded-xl border-2 border-dashed px-4 py-3 text-xs transition-colors ${
          isDraggingOver
            ? 'border-amber-400 bg-amber-500/10 text-amber-200'
            : 'border-slate-700 bg-slate-900/50 text-slate-400'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <ImageIcon className="h-4 w-4 text-amber-400" />
          <span>
            Kéo thả nhiều file <strong>PNG / WebP / Sprite Sheet</strong> vào đây để import cho loài{' '}
            <strong className="text-slate-200">{selectedSpecies?.name ?? 'Chưa chọn'}</strong>.
          </span>
        </div>
        <span className="font-mono text-[11px] text-slate-500">Pixel-perfect • Alpha supported</span>
      </div>

      {/* Alerts */}
      {importErrors.length > 0 && (
        <div className="rounded-xl border border-red-500/40 bg-red-950/40 p-3 text-xs text-red-200 space-y-1">
          {importErrors.map((err, i) => (
            <div key={i} className="flex items-center gap-2">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-400" />
              <span>{err}</span>
            </div>
          ))}
        </div>
      )}

      {statusMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-3 py-2 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Main Split: Asset List + Sprite Sheet Cutter */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Asset List */}
        <div className="lg:col-span-4 space-y-2 overflow-y-auto pr-1">
          {visibleAssets.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/40 p-6 text-center text-xs text-slate-400">
              Chưa có tài nguyên ảnh nào. Hãy kéo thả hoặc nhấn Import.
            </div>
          ) : (
            visibleAssets.map((asset) => {
              const isSelected = asset.id === activeAsset?.id;
              return (
                <div
                  key={asset.id}
                  onClick={() => {
                    setSelectedAssetId(asset.id);
                    setSelectedFrames([]);
                  }}
                  className={`rounded-xl border p-2.5 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-amber-500/80 bg-slate-800/90'
                      : 'border-slate-800 bg-slate-900/75 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="h-11 w-11 shrink-0 rounded-lg border border-slate-700 overflow-hidden flex items-center justify-center"
                        style={{
                          backgroundImage:
                            'repeating-conic-gradient(#1e293b 0% 25%, #0f172a 0% 50%)',
                          backgroundSize: '10px 10px',
                        }}
                      >
                        <img
                          src={asset.src}
                          alt={asset.name}
                          className="max-h-full max-w-full object-contain"
                          style={{ imageRendering: 'pixelated' }}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-slate-100">
                          {asset.name}
                        </div>
                        <div className="font-mono text-[10px] text-slate-400">
                          {asset.width}×{asset.height}px • {asset.totalFrames} frames
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[10px]">
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 uppercase text-amber-300">
                            {asset.format}
                          </span>
                          <span className="text-slate-400">{formatBytes(asset.byteSize)}</span>
                          {asset.hasAlpha && (
                            <span className="text-emerald-400">Alpha</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      title="Xóa asset"
                      onClick={(e) => {
                        e.stopPropagation();
                        void deleteAsset(asset.id);
                      }}
                      className="rounded p-1.5 text-slate-400 hover:bg-red-950/60 hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right: Sprite Sheet Cutter & Frame Assignment */}
        <div className="lg:col-span-8 flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-4 overflow-y-auto">
          {!activeAsset ? (
            <div className="flex flex-1 items-center justify-center text-sm text-slate-500">
              Chọn một tài nguyên bên trái để xem trước và cắt frame.
            </div>
          ) : (
            <>
              {/* Top Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-200">{activeAsset.name}</span>
                  {selectedSpecies && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          void updateSpecies(selectedSpecies.id, {
                            spriteSheetAssetId: activeAsset.id,
                          });
                          setStatusMessage(
                            `Đã gắn "${activeAsset.name}" làm Sprite Sheet chính cho ${selectedSpecies.name}.`
                          );
                        }}
                        className="flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-700 cursor-pointer"
                      >
                        <Layers className="h-3 w-3 text-amber-400" />
                        <span>Đặt làm Sheet chính</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void updateSpecies(selectedSpecies.id, {
                            avatarSrc: activeAsset.src,
                          });
                          setStatusMessage(
                            `Đã đặt "${activeAsset.name}" làm Avatar cho ${selectedSpecies.name}.`
                          );
                        }}
                        className="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-700 cursor-pointer"
                      >
                        Đặt làm Avatar
                      </button>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowGrid((g) => !g)}
                    className={`flex items-center gap-1 rounded border px-2 py-1 text-[11px] cursor-pointer ${
                      showGrid
                        ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                        : 'border-slate-700 bg-slate-800 text-slate-400'
                    }`}
                  >
                    <Grid className="h-3 w-3" />
                    <span>Lưới cắt</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.25, Number((z - 0.25).toFixed(2))))}
                    className="rounded border border-slate-700 bg-slate-800 p-1 text-slate-300 hover:bg-slate-700 cursor-pointer"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-10 text-center font-mono text-[11px] text-slate-300">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(4, Number((z + 0.25).toFixed(2))))}
                    className="rounded border border-slate-700 bg-slate-800 p-1 text-slate-300 hover:bg-slate-700 cursor-pointer"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Cutter Parameters */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Frame Width (px)</label>
                  <input
                    type="number"
                    min={1}
                    max={activeAsset.width}
                    value={activeAsset.frameWidth}
                    onChange={(e) =>
                      handleFrameDimensionsChange(Number(e.target.value), activeAsset.frameHeight)
                    }
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Frame Height (px)</label>
                  <input
                    type="number"
                    min={1}
                    max={activeAsset.height}
                    value={activeAsset.frameHeight}
                    onChange={(e) =>
                      handleFrameDimensionsChange(activeAsset.frameWidth, Number(e.target.value))
                    }
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Số cột (Cols)</label>
                  <input
                    type="number"
                    min={1}
                    max={128}
                    value={activeAsset.cols}
                    onChange={(e) => handleColsRowsChange(Number(e.target.value), activeAsset.rows)}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Số hàng (Rows)</label>
                  <input
                    type="number"
                    min={1}
                    max={128}
                    value={activeAsset.rows}
                    onChange={(e) => handleColsRowsChange(activeAsset.cols, Number(e.target.value))}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
                  />
                </div>
              </div>

              {cutInfo && cutInfo.warnings.length > 0 && (
                <div className="rounded-lg border border-amber-500/35 bg-amber-950/30 px-3 py-2 text-[11px] text-amber-200">
                  {cutInfo.warnings.join(' ')}
                </div>
              )}

              {/* Interactive Sprite Sheet Canvas with Clickable Grid */}
              <div
                className="relative max-h-[340px] overflow-auto rounded-xl border border-slate-800 p-3"
                style={{
                  backgroundImage:
                    'repeating-conic-gradient(#1e293b 0% 25%, #0f172a 0% 50%)',
                  backgroundSize: '16px 16px',
                }}
              >
                <div
                  className="relative inline-block"
                  style={{
                    width: activeAsset.width * zoom,
                    height: activeAsset.height * zoom,
                  }}
                >
                  <img
                    src={activeAsset.src}
                    alt={activeAsset.name}
                    draggable={false}
                    className="block select-none"
                    style={{
                      width: activeAsset.width * zoom,
                      height: activeAsset.height * zoom,
                      imageRendering: 'pixelated',
                    }}
                  />

                  {showGrid &&
                    Array.from({ length: activeAsset.totalFrames }, (_, idx) => {
                      const col = idx % activeAsset.cols;
                      const row = Math.floor(idx / activeAsset.cols);
                      const isPicked = selectedFrames.includes(idx);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => toggleFrame(idx)}
                          title={`Frame #${idx} (${col}, ${row})`}
                          style={{
                            left: col * activeAsset.frameWidth * zoom,
                            top: row * activeAsset.frameHeight * zoom,
                            width: activeAsset.frameWidth * zoom,
                            height: activeAsset.frameHeight * zoom,
                          }}
                          className={`absolute border text-left transition-colors cursor-pointer ${
                            isPicked
                              ? 'border-amber-400 bg-amber-400/30'
                              : 'border-sky-400/30 hover:border-sky-300 hover:bg-sky-400/15'
                          }`}
                        >
                          <span className="inline-block rounded-br bg-black/70 px-1 font-mono text-[9px] text-slate-200">
                            {idx}
                          </span>
                        </button>
                      );
                    })}
                </div>
              </div>

              {/* Frame Selection Helpers & Assign to Animation */}
              <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-amber-300">
                      Đã chọn: {selectedFrames.length} frames
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedFrames(
                          Array.from({ length: activeAsset.totalFrames }, (_, i) => i)
                        )
                      }
                      className="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-700 cursor-pointer"
                    >
                      Chọn tất cả
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedFrames([])}
                      className="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-700 cursor-pointer"
                    >
                      Bỏ chọn
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-slate-400">Dải:</span>
                    <input
                      type="number"
                      min={0}
                      max={Math.max(0, activeAsset.totalFrames - 1)}
                      value={rangeStart}
                      onChange={(e) => setRangeStart(Number(e.target.value))}
                      className="w-14 rounded border border-slate-700 bg-slate-900 px-1.5 py-1 font-mono text-[11px]"
                    />
                    <span className="text-slate-500">→</span>
                    <input
                      type="number"
                      min={0}
                      max={Math.max(0, activeAsset.totalFrames - 1)}
                      value={rangeEnd}
                      onChange={(e) => setRangeEnd(Number(e.target.value))}
                      className="w-14 rounded border border-slate-700 bg-slate-900 px-1.5 py-1 font-mono text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={selectRange}
                      className="rounded border border-sky-500/40 bg-sky-500/15 px-2 py-1 text-[11px] text-sky-300 hover:bg-sky-500/25 cursor-pointer"
                    >
                      Chọn dải
                    </button>
                  </div>
                </div>

                {/* Assign to Animation */}
                {selectedSpecies && (
                  <div className="flex flex-wrap items-end gap-2 border-t border-slate-800 pt-3">
                    <div className="min-w-[160px] flex-1">
                      <label className="block text-[10px] text-slate-400 mb-1">
                        Gắn vào Animation ({selectedSpecies.name})
                      </label>
                      <select
                        value={targetAnimId}
                        onChange={(e) => setTargetAnimId(e.target.value)}
                        className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100"
                      >
                        <option value="__new__">+ Tạo Animation mới</option>
                        {selectedSpecies.animations.map((anim) => (
                          <option key={anim.id} value={anim.id}>
                            Ghi đè: {anim.displayName} ({anim.frames.length}f)
                          </option>
                        ))}
                      </select>
                    </div>

                    {targetAnimId === '__new__' && (
                      <>
                        <div className="w-28">
                          <label className="block text-[10px] text-slate-400 mb-1">Key</label>
                          <input
                            type="text"
                            value={newAnimName}
                            onChange={(e) => setNewAnimName(e.target.value)}
                            className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5 font-mono text-xs text-slate-100"
                          />
                        </div>
                        <div className="w-32">
                          <label className="block text-[10px] text-slate-400 mb-1">Tên hiển thị</label>
                          <input
                            type="text"
                            value={newAnimDisplayName}
                            onChange={(e) => setNewAnimDisplayName(e.target.value)}
                            className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
                          />
                        </div>
                        <div className="w-28">
                          <label className="block text-[10px] text-slate-400 mb-1">Nhóm</label>
                          <select
                            value={newAnimCategory}
                            onChange={(e) =>
                              setNewAnimCategory(e.target.value as AnimationCategory)
                            }
                            className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"
                          >
                            {ANIM_CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="w-16">
                          <label className="block text-[10px] text-slate-400 mb-1">FPS</label>
                          <input
                            type="number"
                            min={1}
                            max={60}
                            value={newAnimFps}
                            onChange={(e) => setNewAnimFps(Number(e.target.value))}
                            className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5 font-mono text-xs text-slate-100"
                          />
                        </div>
                      </>
                    )}

                    <button
                      type="button"
                      disabled={selectedFrames.length === 0}
                      onClick={() => void handleAssignFrames()}
                      className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-40 cursor-pointer"
                    >
                      <Film className="h-3.5 w-3.5" />
                      <span>Lưu vào Animation</span>
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
