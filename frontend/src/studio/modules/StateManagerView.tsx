import { useMemo, useState } from 'react';
import { ArrowRight, GitBranch, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import type {
  DragonStateDef,
  StateTransitionRule,
  TransitionConditionType,
} from '../../runtime/types';
import { useStudioStore } from '../store/useStudioStore';

const CONDITION_TYPES: Array<{ value: TransitionConditionType; label: string }> = [
  { value: 'timer', label: 'Hết thời gian (Timer)' },
  { value: 'movement_start', label: 'Bắt đầu di chuyển' },
  { value: 'movement_stop', label: 'Dừng di chuyển' },
  { value: 'stat_below', label: 'Chỉ số dưới ngưỡng' },
  { value: 'stat_above', label: 'Chỉ số trên ngưỡng' },
  { value: 'interaction', label: 'Tương tác người chơi' },
  { value: 'manual', label: 'Thủ công (API)' },
];

const PRESET_COLORS = ['#38bdf8', '#22c55e', '#a855f7', '#f59e0b', '#ec4899', '#ef4444'];

export function StateManagerView() {
  const { speciesList, selectedSpeciesId, updateSpecies } = useStudioStore();

  const selectedSpecies = useMemo(
    () => speciesList.find((s) => s.id === selectedSpeciesId) ?? speciesList[0] ?? null,
    [speciesList, selectedSpeciesId]
  );

  const [selectedStateId, setSelectedStateId] = useState<string | null>(
    selectedSpecies?.states[0]?.id ?? null
  );

  // Add State form
  const [newStateName, setNewStateName] = useState('');

  // Add Transition form
  const [fromId, setFromId] = useState<string>('');
  const [toId, setToId] = useState<string>('');
  const [condType, setCondType] = useState<TransitionConditionType>('timer');
  const [condKey, setCondKey] = useState('hunger');
  const [condValue, setCondValue] = useState('30');
  const [trPriority, setTrPriority] = useState(1);

  if (!selectedSpecies) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-slate-400">
        Vui lòng chọn một loài rồng trong Dragon Library.
      </div>
    );
  }

  const states = selectedSpecies.states;
  const transitions = selectedSpecies.transitions;

  const activeState: DragonStateDef | null =
    states.find((s) => s.id === selectedStateId) ?? states[0] ?? null;

  const updateState = (stateId: string, patch: Partial<DragonStateDef>) => {
    const next = states.map((s) => (s.id === stateId ? { ...s, ...patch } : s));
    void updateSpecies(selectedSpecies.id, { states: next });
  };

  const handleAddState = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = newStateName.trim().toUpperCase().replace(/\s+/g, '_');
    if (!raw) return;
    const id = `state_${raw.toLowerCase()}_${Date.now().toString(36).slice(-3)}`;
    const created: DragonStateDef = {
      id,
      name: raw,
      animationId: selectedSpecies.animations[0]?.id ?? '',
      priority: states.length + 1,
      interruptible: true,
      loop: true,
      minDurationSec: 2,
      maxDurationSec: 5,
      color: PRESET_COLORS[states.length % PRESET_COLORS.length],
    };
    void updateSpecies(selectedSpecies.id, { states: [...states, created] });
    setSelectedStateId(created.id);
    setNewStateName('');
  };

  const handleDeleteState = (stateId: string) => {
    if (states.length <= 1) return;
    const nextStates = states.filter((s) => s.id !== stateId);
    const nextTransitions = transitions.filter(
      (t) => t.fromStateId !== stateId && t.toStateId !== stateId
    );
    void updateSpecies(selectedSpecies.id, {
      states: nextStates,
      transitions: nextTransitions,
    });
    if (selectedStateId === stateId) {
      setSelectedStateId(nextStates[0]?.id ?? null);
    }
  };

  const handleAddTransition = () => {
    const src = fromId || activeState?.id || states[0]?.id;
    const dst = toId || states.find((s) => s.id !== src)?.id || states[0]?.id;
    if (!src || !dst || src === dst) return;

    const rule: StateTransitionRule = {
      id: `tr_${Date.now().toString(36)}`,
      fromStateId: src,
      toStateId: dst,
      conditionType: condType,
      conditionKey:
        condType === 'stat_below' || condType === 'stat_above' || condType === 'interaction'
          ? condKey
          : undefined,
      conditionValue:
        condType === 'stat_below' || condType === 'stat_above'
          ? Number(condValue) || 30
          : undefined,
      priority: trPriority,
    };
    void updateSpecies(selectedSpecies.id, { transitions: [...transitions, rule] });
  };

  const handleDeleteTransition = (trId: string) => {
    void updateSpecies(selectedSpecies.id, {
      transitions: transitions.filter((t) => t.id !== trId),
    });
  };

  // Compute SVG node positions in a clean circle
  const svgW = 520;
  const svgH = 260;
  const cx = svgW / 2;
  const cy = svgH / 2;
  const rx = 185;
  const ry = 88;
  const nodePositions = new Map<string, { x: number; y: number }>();
  states.forEach((st, idx) => {
    const angle = (idx / Math.max(1, states.length)) * Math.PI * 2 - Math.PI / 2;
    nodePositions.set(st.id, {
      x: cx + Math.cos(angle) * rx,
      y: cy + Math.sin(angle) * ry,
    });
  });

  return (
    <div className="flex h-full flex-col gap-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-slate-100">Module 4: State Manager</h2>
          <p className="text-xs text-slate-400">
            State Machine cho <strong className="text-amber-300">{selectedSpecies.name}</strong> — Quản lý trạng thái, animation liên kết, độ ưu tiên &amp; sơ đồ chuyển đổi.
          </p>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-12">
        {/* Left: State List */}
        <div className="lg:col-span-3 flex flex-col gap-2 rounded-xl border border-slate-800 bg-slate-900/75 p-3 overflow-y-auto">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Trạng thái ({states.length})
          </div>

          <form onSubmit={handleAddState} className="flex gap-1.5">
            <input
              type="text"
              value={newStateName}
              onChange={(e) => setNewStateName(e.target.value)}
              placeholder="VD: SLEEPING"
              className="flex-1 min-w-0 rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
            />
            <button
              type="submit"
              className="rounded bg-amber-500 px-2.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </form>

          <div className="space-y-1.5">
            {states.map((st) => {
              const isSelected = st.id === activeState?.id;
              const anim = selectedSpecies.animations.find((a) => a.id === st.animationId);
              return (
                <div
                  key={st.id}
                  onClick={() => setSelectedStateId(st.id)}
                  className={`flex items-center justify-between rounded-lg border px-2.5 py-2 text-xs cursor-pointer ${
                    isSelected
                      ? 'border-amber-500/70 bg-amber-500/15'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: st.color }}
                      />
                      <span className="font-mono font-semibold text-slate-100">{st.name}</span>
                      <span className="rounded bg-slate-800 px-1 text-[9px] text-slate-400">
                        P{st.priority}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-[10px] text-slate-400">
                      Anim: {anim?.displayName ?? 'Fallback'} •{' '}
                      {st.interruptible ? 'Ngắt được' : 'Khóa'}
                    </div>
                  </div>
                  {states.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteState(st.id);
                      }}
                      className="rounded p-1 text-slate-500 hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Center: State Diagram & Transition Rules */}
        <div className="lg:col-span-5 flex flex-col gap-3 min-h-0">
          {/* SVG State Diagram */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                <GitBranch className="h-4 w-4 text-amber-400" />
                <span>Sơ đồ chuyển trạng thái</span>
              </div>
              <span className="text-[10px] text-slate-400">Click node để chọn</span>
            </div>

            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full rounded-lg border border-slate-800 bg-slate-950"
            >
              <defs>
                <marker
                  id="arrow"
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
                </marker>
              </defs>

              {/* Edges */}
              {transitions.map((tr) => {
                const p1 = nodePositions.get(tr.fromStateId);
                const p2 = nodePositions.get(tr.toStateId);
                if (!p1 || !p2) return null;
                const dx = p2.x - p1.x;
                const dy = p2.y - p1.y;
                const len = Math.hypot(dx, dy) || 1;
                const ux = dx / len;
                const uy = dy / len;
                const x1 = p1.x + ux * 42;
                const y1 = p1.y + uy * 18;
                const x2 = p2.x - ux * 44;
                const y2 = p2.y - uy * 20;

                const isHighlighted =
                  tr.fromStateId === activeState?.id || tr.toStateId === activeState?.id;

                return (
                  <g key={tr.id}>
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={isHighlighted ? '#f59e0b' : '#475569'}
                      strokeWidth={isHighlighted ? 2 : 1.4}
                      markerEnd="url(#arrow)"
                    />
                  </g>
                );
              })}

              {/* Nodes */}
              {states.map((st) => {
                const pos = nodePositions.get(st.id);
                if (!pos) return null;
                const isSelected = st.id === activeState?.id;
                return (
                  <g
                    key={st.id}
                    onClick={() => setSelectedStateId(st.id)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={pos.x - 46}
                      y={pos.y - 16}
                      width={92}
                      height={32}
                      rx={8}
                      fill={isSelected ? '#1e293b' : '#0f172a'}
                      stroke={isSelected ? '#f59e0b' : st.color}
                      strokeWidth={isSelected ? 2.5 : 1.5}
                    />
                    <text
                      x={pos.x}
                      y={pos.y + 4}
                      textAnchor="middle"
                      fill="#f8fafc"
                      fontSize="10"
                      fontFamily="monospace"
                      fontWeight="bold"
                    >
                      {st.name.slice(0, 11)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Transitions Builder & List */}
          <div className="flex flex-1 flex-col rounded-xl border border-slate-800 bg-slate-900/80 p-3 overflow-y-auto">
            <div className="text-xs font-semibold text-slate-200 mb-2">
              Quy tắc chuyển trạng thái ({transitions.length})
            </div>

            <div className="grid grid-cols-2 gap-1.5 mb-2.5 text-xs">
              <select
                value={fromId || activeState?.id || ''}
                onChange={(e) => setFromId(e.target.value)}
                className="rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-[11px]"
              >
                {states.map((s) => (
                  <option key={s.id} value={s.id}>
                    Từ: {s.name}
                  </option>
                ))}
              </select>
              <select
                value={toId}
                onChange={(e) => setToId(e.target.value)}
                className="rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-[11px]"
              >
                <option value="">-- Chọn đích --</option>
                {states.map((s) => (
                  <option key={s.id} value={s.id}>
                    Sang: {s.name}
                  </option>
                ))}
              </select>
              <select
                value={condType}
                onChange={(e) => setCondType(e.target.value as TransitionConditionType)}
                className="rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-[11px]"
              >
                {CONDITION_TYPES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
              <div className="flex gap-1">
                {(condType === 'stat_below' || condType === 'stat_above') && (
                  <>
                    <select
                      value={condKey}
                      onChange={(e) => setCondKey(e.target.value)}
                      className="rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px]"
                    >
                      <option value="hunger">hunger</option>
                      <option value="energy">energy</option>
                      <option value="happiness">happiness</option>
                    </select>
                    <input
                      type="number"
                      value={condValue}
                      onChange={(e) => setCondValue(e.target.value)}
                      className="w-12 rounded border border-slate-700 bg-slate-950 px-1.5 py-1 font-mono text-[11px]"
                    />
                  </>
                )}
                {condType === 'interaction' && (
                  <input
                    type="text"
                    value={condKey}
                    onChange={(e) => setCondKey(e.target.value)}
                    placeholder="feed / pet"
                    className="flex-1 min-w-0 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px]"
                  />
                )}
                <input
                  type="number"
                  min={1}
                  max={20}
                  title="Priority"
                  value={trPriority}
                  onChange={(e) => setTrPriority(Number(e.target.value))}
                  className="w-12 rounded border border-slate-700 bg-slate-950 px-1.5 py-1 font-mono text-[11px]"
                />
                <button
                  type="button"
                  onClick={handleAddTransition}
                  className="rounded bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  Thêm
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              {transitions.map((tr) => {
                const src = states.find((s) => s.id === tr.fromStateId);
                const dst = states.find((s) => s.id === tr.toStateId);
                return (
                  <div
                    key={tr.id}
                    className="flex items-center justify-between rounded border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-[11px]"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-mono font-semibold text-slate-200">
                        {src?.name ?? '?'}
                      </span>
                      <ArrowRight className="h-3 w-3 text-amber-400 shrink-0" />
                      <span className="font-mono font-semibold text-slate-200">
                        {dst?.name ?? '?'}
                      </span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-sky-300">
                        {tr.conditionType}
                        {tr.conditionKey ? `(${tr.conditionKey}` : ''}
                        {tr.conditionValue !== undefined ? `:${tr.conditionValue})` : tr.conditionKey ? ')' : ''}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">P{tr.priority}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteTransition(tr.id)}
                      className="text-slate-500 hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: State Properties Inspector */}
        <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-slate-900/80 p-4 space-y-3 overflow-y-auto">
          {!activeState ? (
            <div className="text-xs text-slate-500">Chọn một trạng thái để chỉnh sửa.</div>
          ) : (
            <>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Thuộc tính State: {activeState.name}
              </h3>

              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Tên State</label>
                <input
                  type="text"
                  value={activeState.name}
                  onChange={(e) =>
                    updateState(activeState.id, {
                      name: e.target.value.toUpperCase().replace(/\s+/g, '_'),
                    })
                  }
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-400 mb-1">
                  Animation tương ứng
                </label>
                <select
                  value={activeState.animationId}
                  onChange={(e) =>
                    updateState(activeState.id, { animationId: e.target.value })
                  }
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
                >
                  <option value="">-- Tự động Fallback --</option>
                  {selectedSpecies.animations.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.displayName} ({a.name})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">
                    Độ ưu tiên (Priority)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={activeState.priority}
                    onChange={(e) =>
                      updateState(activeState.id, { priority: Number(e.target.value) })
                    }
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Màu hiển thị</label>
                  <div className="flex items-center gap-1.5 pt-1">
                    {PRESET_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => updateState(activeState.id, { color: c })}
                        className={`h-5 w-5 rounded-full border-2 cursor-pointer ${
                          activeState.color === c ? 'border-white' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Min Duration (s)</label>
                  <input
                    type="number"
                    min={0.2}
                    step={0.5}
                    value={activeState.minDurationSec}
                    onChange={(e) =>
                      updateState(activeState.id, {
                        minDurationSec: Number(e.target.value),
                      })
                    }
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Max Duration (s)</label>
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={activeState.maxDurationSec}
                    onChange={(e) =>
                      updateState(activeState.id, {
                        maxDurationSec: Number(e.target.value),
                      })
                    }
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-slate-100"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeState.interruptible}
                    onChange={(e) =>
                      updateState(activeState.id, { interruptible: e.target.checked })
                    }
                    className="accent-amber-500"
                  />
                  <span>Cho phép ngắt bởi hành vi khác (Interruptible)</span>
                </label>

                <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeState.loop}
                    onChange={(e) => updateState(activeState.id, { loop: e.target.checked })}
                    className="accent-amber-500"
                  />
                  <span>Lặp animation khi ở trạng thái này</span>
                </label>
              </div>

              {!activeState.interruptible && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-950/30 p-2.5 text-[11px] text-amber-200">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400" />
                  <span>
                    Trạng thái đang khóa trong {activeState.minDurationSec}s đầu; chỉ hành vi có Priority &gt; {activeState.priority} mới ngắt được.
                  </span>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
