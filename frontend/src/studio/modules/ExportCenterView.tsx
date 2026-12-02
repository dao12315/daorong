import { useMemo, useState } from 'react';
import JSZip from 'jszip';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileArchive,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { EventBus, GAME_EVENTS } from '../../game/EventBus';
import type { DASProjectManifest } from '../../runtime/types';
import { useStudioStore } from '../store/useStudioStore';
import { validateSpeciesForExport } from '../validation/validateSpecies';

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ExportCenterView() {
  const { speciesList, assets, islandConfigs, selectedSpeciesId } = useStudioStore();
  const [exportScope, setExportScope] = useState<'all' | 'selected'>('all');
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const targetSpecies = useMemo(() => {
    if (exportScope === 'selected' && selectedSpeciesId) {
      return speciesList.filter((s) => s.id === selectedSpeciesId);
    }
    return speciesList;
  }, [exportScope, selectedSpeciesId, speciesList]);

  const issues = useMemo(
    () => targetSpecies.flatMap((sp) => validateSpeciesForExport(sp, assets)),
    [targetSpecies, assets]
  );

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;

  const buildManifest = (): DASProjectManifest => {
    const usedAssetIds = new Set<string>();
    for (const sp of targetSpecies) {
      if (sp.spriteSheetAssetId) usedAssetIds.add(sp.spriteSheetAssetId);
      for (const anim of sp.animations) {
        if (anim.assetId) usedAssetIds.add(anim.assetId);
        for (const f of anim.frames) usedAssetIds.add(f.assetId);
      }
    }
    return {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      species: targetSpecies,
      assets: assets.filter((a) => usedAssetIds.has(a.id)),
      islandConfigs,
    };
  };

  const handleExportJson = () => {
    const manifest = buildManifest();
    const blob = new Blob([JSON.stringify(manifest, null, 2)], {
      type: 'application/json',
    });
    const name =
      exportScope === 'selected' && targetSpecies[0]
        ? `${targetSpecies[0].id}-package.json`
        : 'dragon-isles-das-manifest.json';
    downloadBlob(blob, name);
    setExportMessage(`Đã xuất file JSON "${name}".`);
  };

  const handleExportZip = async () => {
    const manifest = buildManifest();
    const zip = new JSZip();

    zip.file('manifest.json', JSON.stringify(manifest, null, 2));
    zip.file('islands.config.json', JSON.stringify(manifest.islandConfigs, null, 2));

    const speciesFolder = zip.folder('species');
    for (const sp of manifest.species) {
      speciesFolder?.file(`${sp.id}.json`, JSON.stringify(sp, null, 2));
    }

    const assetsFolder = zip.folder('assets');
    for (const asset of manifest.assets) {
      if (asset.src.startsWith('data:')) {
        const base64 = asset.src.split(',')[1];
        if (base64) {
          assetsFolder?.file(asset.name, base64, { base64: true });
        }
      }
    }

    const blob = await zip.generateAsync({ type: 'blob' });
    const zipName =
      exportScope === 'selected' && targetSpecies[0]
        ? `${targetSpecies[0].id}-das-package.zip`
        : 'dragon-isles-das-package.zip';
    downloadBlob(blob, zipName);
    setExportMessage(`Đã xuất gói ZIP "${zipName}" thành công.`);
  };

  const handleHotReloadGame = () => {
    EventBus.emit(GAME_EVENTS.STUDIO_HOT_RELOAD);
    setExportMessage(
      'Đã gửi lệnh Hot-Reload an toàn tới DragonRuntime trong Game (9 hòn đảo).'
    );
  };

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-100">Module 9: Export Center</h2>
          <p className="text-xs text-slate-400">
            Kiểm tra tính toàn vẹn dữ liệu, xuất gói JSON/ZIP chuẩn hóa và Hot-Reload an toàn vào gameplay 9 đảo.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={exportScope}
            onChange={(e) => setExportScope(e.target.value as 'all' | 'selected')}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200"
          >
            <option value="all">Toàn bộ thư viện ({speciesList.length} loài)</option>
            <option value="selected">Chỉ loài đang chọn</option>
          </select>

          <button
            type="button"
            onClick={handleHotReloadGame}
            className="flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Hot-Reload vào Game</span>
          </button>
        </div>
      </div>

      {exportMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-3 py-2 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{exportMessage}</span>
        </div>
      )}

      {/* Pre-export Validation */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 flex-1 min-h-0">
        <div className="lg:col-span-7 flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-4 overflow-y-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-200">
              <ShieldCheck className="h-4 w-4 text-sky-400" />
              <span>Kiểm tra dữ liệu trước khi Export</span>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="text-red-400">{errorCount} Errors</span>
              <span className="text-amber-300">{warningCount} Warnings</span>
            </div>
          </div>

          {issues.length === 0 ? (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-950/25 p-4 text-xs text-emerald-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>Tất cả loài rồng hợp lệ, không phát hiện lỗi thiếu frame/animation/state!</span>
            </div>
          ) : (
            <div className="space-y-2">
              {issues.map((issue, idx) => (
                <div
                  key={idx}
                  className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                    issue.severity === 'error'
                      ? 'border-red-500/40 bg-red-950/35 text-red-200'
                      : 'border-amber-500/35 bg-amber-950/30 text-amber-200'
                  }`}
                >
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-mono">[{issue.speciesId}]</strong> {issue.message}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Export Actions */}
        <div className="lg:col-span-5 flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
            Xuất Package
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            Package bao gồm: <span className="font-mono text-slate-300">manifest.json</span>, cấu hình từng loài (<span className="font-mono text-slate-300">species/*.json</span>), cấu hình 9 đảo (<span className="font-mono text-slate-300">islands.config.json</span>) và Sprite Sheets đã import.
          </p>

          <button
            type="button"
            disabled={errorCount > 0}
            onClick={() => void handleExportZip()}
            className="flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-40 cursor-pointer"
          >
            <FileArchive className="h-4 w-4" />
            <span>Xuất gói ZIP (.zip)</span>
          </button>

          <button
            type="button"
            disabled={errorCount > 0}
            onClick={handleExportJson}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-xs font-semibold text-slate-100 hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Xuất Manifest JSON (.json)</span>
          </button>

          {errorCount > 0 && (
            <div className="text-[11px] text-red-400">
              Vui lòng sửa {errorCount} lỗi (Errors) trước khi xuất package.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
