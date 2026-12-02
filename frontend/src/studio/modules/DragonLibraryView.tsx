import { useMemo, useState } from 'react';
import {
  Copy,
  Edit3,
  Flame,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { ISLANDS_CONFIG, type IslandId } from '../../config/islands.config';
import type { ElementType } from '../../runtime/types';
import { slugifySpeciesId, useStudioStore } from '../store/useStudioStore';

const ELEMENTS: ElementType[] = [
  'fire',
  'water',
  'nature',
  'ice',
  'electric',
  'earth',
  'wind',
  'light',
  'shadow',
  'arcane',
];

const ELEMENT_BADGE: Record<ElementType, string> = {
  fire: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  water: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
  nature: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  ice: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/30',
  electric: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  earth: 'bg-amber-700/30 text-amber-300 border-amber-600/30',
  wind: 'bg-teal-500/20 text-teal-300 border-teal-500/30',
  light: 'bg-amber-300/20 text-amber-200 border-amber-300/30',
  shadow: 'bg-purple-900/40 text-purple-300 border-purple-500/30',
  arcane: 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/30',
};

export function DragonLibraryView() {
  const {
    speciesList,
    selectedSpeciesId,
    sampleInstances,
    selectSpecies,
    createSpecies,
    updateSpecies,
    duplicateSpecies,
    deleteSpecies,
    addSampleInstance,
    removeSampleInstance,
  } = useStudioStore();

  const [search, setSearch] = useState('');
  const [elementFilter, setElementFilter] = useState<ElementType | 'all'>('all');
  const [inspectorTab, setInspectorTab] = useState<'species' | 'instances'>('species');

  // New species modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newId, setNewId] = useState('');
  const [newElement, setNewElement] = useState<ElementType>('fire');
  const [newDesc, setNewDesc] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);

  // New sample instance form
  const [spawnIslandId, setSpawnIslandId] = useState<IslandId>('dragon_haven');
  const [spawnNickname, setSpawnNickname] = useState('');

  // Confirm delete state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredSpecies = useMemo(() => {
    const q = search.trim().toLowerCase();
    return speciesList.filter((sp) => {
      if (elementFilter !== 'all' && sp.element !== elementFilter) return false;
      if (!q) return true;
      return (
        sp.name.toLowerCase().includes(q) ||
        sp.id.toLowerCase().includes(q) ||
        sp.element.toLowerCase().includes(q)
      );
    });
  }, [speciesList, search, elementFilter]);

  const selectedSpecies = useMemo(
    () => speciesList.find((s) => s.id === selectedSpeciesId) ?? null,
    [speciesList, selectedSpeciesId]
  );

  const selectedInstances = useMemo(
    () => sampleInstances.filter((inst) => inst.speciesId === selectedSpecies?.id),
    [sampleInstances, selectedSpecies]
  );

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    const res = await createSpecies({
      id: newId || slugifySpeciesId(newName),
      name: newName,
      element: newElement,
      description: newDesc,
    });
    if (!res.ok) {
      setCreateError(res.error ?? 'Không thể tạo loài rồng.');
      return;
    }
    setIsCreateOpen(false);
    setNewName('');
    setNewId('');
    setNewDesc('');
  };

  return (
    <div className="flex h-full flex-col gap-4">
      {/* Header & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-100">Module 1: Dragon Library</h2>
          <p className="text-xs text-slate-400">
            Quản lý loài rồng (Species) dùng chung tài nguyên &amp; cá thể (Dragon Instance) xuất hiện trên các đảo.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setCreateError(null);
            setIsCreateOpen(true);
          }}
          className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Thêm loài rồng</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên hoặc ID loài rồng..."
            className="w-full rounded-lg border border-slate-700 bg-slate-900 py-2 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
          />
        </div>

        <select
          value={elementFilter}
          onChange={(e) => setElementFilter(e.target.value as ElementType | 'all')}
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 focus:border-amber-500 focus:outline-none"
        >
          <option value="all">Tất cả nguyên tố</option>
          {ELEMENTS.map((el) => (
            <option key={el} value={el}>
              {el.toUpperCase()}
            </option>
          ))}
        </select>
      </div>

      {/* Main Split: Species List + Inspector */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left List */}
        <div className="lg:col-span-5 space-y-2.5 overflow-y-auto pr-1">
          {filteredSpecies.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/50 p-6 text-center text-xs text-slate-400">
              Không tìm thấy loài rồng phù hợp.
            </div>
          ) : (
            filteredSpecies.map((sp) => {
              const isSelected = sp.id === selectedSpecies?.id;
              const instanceCount = sampleInstances.filter((i) => i.speciesId === sp.id).length;

              return (
                <div
                  key={sp.id}
                  onClick={() => selectSpecies(sp.id)}
                  className={`rounded-xl border p-3 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-amber-500/80 bg-slate-800/90'
                      : 'border-slate-800 bg-slate-900/75 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-700 bg-slate-950">
                        {sp.avatarSrc ? (
                          <img
                            src={sp.avatarSrc}
                            alt={sp.name}
                            className="h-full w-full object-cover"
                            style={{ imageRendering: 'pixelated' }}
                          />
                        ) : (
                          <Flame className="h-5 w-5 text-amber-400" />
                        )}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-semibold text-slate-100">{sp.name}</span>
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-medium uppercase ${ELEMENT_BADGE[sp.element]}`}
                          >
                            {sp.element}
                          </span>
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-slate-400">{sp.id}</div>
                        <div className="mt-1 text-[11px] text-slate-400">
                          {sp.animations.length} anims • {sp.states.length} states • {instanceCount} instances • v{sp.version}
                        </div>
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        title="Nhân bản loài"
                        onClick={() => void duplicateSpecies(sp.id)}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-slate-700 hover:text-slate-100 cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>

                      {confirmDeleteId === sp.id ? (
                        <button
                          type="button"
                          onClick={() => {
                            void deleteSpecies(sp.id);
                            setConfirmDeleteId(null);
                          }}
                          className="rounded-md bg-red-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-red-500 cursor-pointer"
                        >
                          Xác nhận xóa
                        </button>
                      ) : (
                        <button
                          type="button"
                          title="Xóa loài"
                          onClick={() => setConfirmDeleteId(sp.id)}
                          className="rounded-md p-1.5 text-slate-400 hover:bg-red-950/60 hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Inspector */}
        <div className="lg:col-span-7 flex flex-col rounded-xl border border-slate-800 bg-slate-900/80 p-4 overflow-y-auto">
          {!selectedSpecies ? (
            <div className="flex flex-1 items-center justify-center text-sm text-slate-500">
              Chọn một loài rồng bên trái để xem hoặc chỉnh sửa.
            </div>
          ) : (
            <div className="space-y-4">
              {/* Inspector Tabs */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setInspectorTab('species')}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                      inspectorTab === 'species'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Thông tin Species</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInspectorTab('instances')}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                      inspectorTab === 'instances'
                        ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Dragon Instances ({selectedInstances.length})</span>
                  </button>
                </div>

                <span className="font-mono text-[11px] text-slate-500">
                  Updated: {new Date(selectedSpecies.updatedAt).toLocaleTimeString()}
                </span>
              </div>

              {inspectorTab === 'species' ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-400 mb-1">
                        ID duy nhất (Read-only)
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={selectedSpecies.id}
                        className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-400"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-400 mb-1">
                        Tên loài rồng
                      </label>
                      <input
                        type="text"
                        value={selectedSpecies.name}
                        onChange={(e) =>
                          void updateSpecies(selectedSpecies.id, { name: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-400 mb-1">
                        Nguyên tố
                      </label>
                      <select
                        value={selectedSpecies.element}
                        onChange={(e) =>
                          void updateSpecies(selectedSpecies.id, {
                            element: e.target.value as ElementType,
                          })
                        }
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                      >
                        {ELEMENTS.map((el) => (
                          <option key={el} value={el}>
                            {el.toUpperCase()}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-400 mb-1">
                        Phiên bản tài nguyên
                      </label>
                      <input
                        type="text"
                        value={selectedSpecies.version}
                        onChange={(e) =>
                          void updateSpecies(selectedSpecies.id, { version: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">
                      Mô tả loài
                    </label>
                    <textarea
                      rows={2}
                      value={selectedSpecies.description}
                      onChange={(e) =>
                        void updateSpecies(selectedSpecies.id, { description: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  {/* Summary Cards of Linked Configs */}
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
                      <div className="text-[11px] text-slate-400">Sprite Sheet</div>
                      <div className="mt-1 truncate font-mono text-xs text-slate-200">
                        {selectedSpecies.spriteSheetAssetId ?? 'Chưa gắn'}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
                      <div className="text-[11px] text-slate-400">Animations</div>
                      <div className="mt-1 text-sm font-semibold text-emerald-400">
                        {selectedSpecies.animations.length} clips
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
                      <div className="text-[11px] text-slate-400">States</div>
                      <div className="mt-1 text-sm font-semibold text-purple-400">
                        {selectedSpecies.states.length} states
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
                      <div className="text-[11px] text-slate-400">Walk / Fly Speed</div>
                      <div className="mt-1 font-mono text-xs text-sky-300">
                        {selectedSpecies.movement.walkSpeed} / {selectedSpecies.movement.flySpeed}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-lg border border-sky-500/25 bg-sky-950/20 p-3 text-xs text-sky-200">
                    <strong>Species vs Dragon Instance:</strong> Loài <span className="font-mono">{selectedSpecies.id}</span> dùng chung Sprite Sheet &amp; Animation, nhưng mỗi cá thể có vị trí, đảo, chỉ số (Hunger/Energy/Happiness) và tính cách riêng.
                  </div>

                  {/* Add Sample Instance */}
                  <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                    <input
                      type="text"
                      value={spawnNickname}
                      onChange={(e) => setSpawnNickname(e.target.value)}
                      placeholder="Tên cá thể (vd: Blaze)"
                      className="flex-1 min-w-[140px] rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                    />
                    <select
                      value={spawnIslandId}
                      onChange={(e) => setSpawnIslandId(e.target.value as IslandId)}
                      className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200"
                    >
                      {ISLANDS_CONFIG.map((isl) => (
                        <option key={isl.id} value={isl.id}>
                          {isl.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        addSampleInstance(selectedSpecies.id, spawnIslandId, spawnNickname);
                        setSpawnNickname('');
                      }}
                      className="flex items-center gap-1 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Tạo Instance</span>
                    </button>
                  </div>

                  {/* Instance List */}
                  <div className="space-y-2">
                    {selectedInstances.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-slate-700 p-4 text-center text-xs text-slate-400">
                        Chưa có cá thể mẫu nào cho loài này.
                      </div>
                    ) : (
                      selectedInstances.map((inst) => (
                        <div
                          key={inst.instanceId}
                          className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2.5 text-xs"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-slate-100">{inst.nickname}</span>
                              <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                                {inst.islandId}
                              </span>
                              <span className="font-mono text-[10px] text-emerald-400">
                                ({inst.position.x}, {inst.position.y})
                              </span>
                            </div>
                            <div className="mt-1 text-[11px] text-slate-400">
                              Hunger: {inst.stats.hunger}% • Energy: {inst.stats.energy}% • Happiness: {inst.stats.happiness}%
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeSampleInstance(inst.instanceId)}
                            className="rounded p-1.5 text-slate-400 hover:bg-red-950/60 hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Create Species Modal */}
      {isCreateOpen && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setIsCreateOpen(false)}
        >
          <form
            onSubmit={(e) => void handleCreateSubmit(e)}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 text-slate-100 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold">Thêm loài rồng mới</h3>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {createError && (
              <div className="rounded-lg border border-red-500/40 bg-red-950/50 px-3 py-2 text-xs text-red-300">
                {createError}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Tên loài rồng *
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="VD: Frost Wyvern"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                ID duy nhất (tự sinh nếu để trống)
              </label>
              <input
                type="text"
                value={newId}
                onChange={(e) => setNewId(e.target.value)}
                placeholder={newName ? slugifySpeciesId(newName) : 'frost-wyvern'}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Nguyên tố</label>
              <select
                value={newElement}
                onChange={(e) => setNewElement(e.target.value as ElementType)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
              >
                {ELEMENTS.map((el) => (
                  <option key={el} value={el}>
                    {el.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Mô tả</label>
              <textarea
                rows={2}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Mô tả đặc điểm loài rồng..."
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="rounded-lg border border-slate-700 px-3.5 py-2 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                Tạo loài rồng
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
