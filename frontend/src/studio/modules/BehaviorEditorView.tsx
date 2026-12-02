import { useMemo, useState } from 'react';
import { Bot, Brain, Plus, Sliders, Trash2 } from 'lucide-react';
import { scoreBehaviors } from '../../runtime/BehaviorEngine';
import type {
  BehaviorActionType,
  BehaviorRule,
  DragonStats,
  PersonalityProfile,
} from '../../runtime/types';
import { useStudioStore } from '../store/useStudioStore';

const ALL_ACTIONS: BehaviorActionType[] = [
  'wander',
  'idle',
  'explore',
  'eat',
  'sleep',
  'play',
  'follow',
  'react',
  'avoid',
];

const PERSONALITY_LABELS: Array<{ key: keyof PersonalityProfile; label: string }> = [
  { key: 'curiosity', label: 'Tò mò (Curiosity)' },
  { key: 'playfulness', label: 'Ham chơi (Playfulness)' },
  { key: 'laziness', label: 'Lười biếng (Laziness)' },
  { key: 'aggression', label: 'Hung hăng (Aggression)' },
  { key: 'shyness', label: 'Nhút nhát (Shyness)' },
];

export function BehaviorEditorView() {
  const { speciesList, selectedSpeciesId, updateSpecies } = useStudioStore();

  const selectedSpecies = useMemo(
    () => speciesList.find((s) => s.id === selectedSpeciesId) ?? speciesList[0] ?? null,
    [speciesList, selectedSpeciesId]
  );

  // Live Utility AI test stats
  const [testStats, setTestStats] = useState<DragonStats>({
    hunger: 75,
    energy: 80,
    happiness: 85,
  });
  const [hasNearbyDragon, setHasNearbyDragon] = useState(false);

  if (!selectedSpecies) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-slate-400">
        Vui lòng chọn một loài rồng trong Dragon Library.
      </div>
    );
  }

  const behavior = selectedSpecies.behavior;

  const updatePersonality = (key: keyof PersonalityProfile, val: number) => {
    void updateSpecies(selectedSpecies.id, {
      behavior: {
        ...behavior,
        defaultPersonality: { ...behavior.defaultPersonality, [key]: val },
      },
    });
  };

  const updateRule = (ruleId: string, patch: Partial<BehaviorRule>) => {
    void updateSpecies(selectedSpecies.id, {
      behavior: {
        ...behavior,
        rules: behavior.rules.map((r) => (r.id === ruleId ? { ...r, ...patch } : r)),
      },
    });
  };

  const addRule = (action: BehaviorActionType) => {
    const newRule: BehaviorRule = {
      id: `rule_${action}_${Date.now().toString(36).slice(-3)}`,
      action,
      weight: 40,
      enabled: true,
    };
    void updateSpecies(selectedSpecies.id, {
      behavior: { ...behavior, rules: [...behavior.rules, newRule] },
    });
  };

  const deleteRule = (ruleId: string) => {
    void updateSpecies(selectedSpecies.id, {
      behavior: {
        ...behavior,
        rules: behavior.rules.filter((r) => r.id !== ruleId),
      },
    });
  };

  const liveScores = scoreBehaviors(
    behavior,
    behavior.defaultPersonality,
    testStats,
    { hasNearbyDragon, allowFlying: selectedSpecies.movement.canFly }
  );

  return (
    <div className="flex h-full flex-col gap-4">
      <div>
        <h2 className="text-xl font-bold text-slate-100">Module 6: Behavior Editor</h2>
        <p className="text-xs text-slate-400">
          Utility AI nội bộ cho <strong className="text-amber-300">{selectedSpecies.name}</strong> — Cấu hình tính cách, quy tắc hành vi &amp; tốc độ tiêu hao chỉ số (không cần API ngoài).
        </p>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Personality & Decay */}
        <div className="lg:col-span-4 space-y-4 rounded-xl border border-slate-800 bg-slate-900/80 p-4 overflow-y-auto">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
            <Sliders className="h-4 w-4" />
            <span>Tính cách mặc định (Personality)</span>
          </div>

          <div className="space-y-3">
            {PERSONALITY_LABELS.map(({ key, label }) => (
              <div key={key}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-300">{label}</span>
                  <span className="font-mono text-amber-300">
                    {behavior.defaultPersonality[key]}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={behavior.defaultPersonality[key]}
                  onChange={(e) => updatePersonality(key, Number(e.target.value))}
                  className="w-full accent-amber-500"
                />
              </div>
            ))}
          </div>

          <div className="border-t border-slate-800 pt-3 space-y-2.5 text-xs">
            <div className="font-semibold text-slate-300">Tốc độ giảm chỉ số (/ phút)</div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Hunger</label>
                <input
                  type="number"
                  step={0.5}
                  min={0}
                  value={behavior.hungerDecayPerMin}
                  onChange={(e) =>
                    void updateSpecies(selectedSpecies.id, {
                      behavior: { ...behavior, hungerDecayPerMin: Number(e.target.value) },
                    })
                  }
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Energy</label>
                <input
                  type="number"
                  step={0.5}
                  min={0}
                  value={behavior.energyDecayPerMin}
                  onChange={(e) =>
                    void updateSpecies(selectedSpecies.id, {
                      behavior: { ...behavior, energyDecayPerMin: Number(e.target.value) },
                    })
                  }
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Happy</label>
                <input
                  type="number"
                  step={0.5}
                  min={0}
                  value={behavior.happinessDecayPerMin}
                  onChange={(e) =>
                    void updateSpecies(selectedSpecies.id, {
                      behavior: { ...behavior, happinessDecayPerMin: Number(e.target.value) },
                    })
                  }
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Center: Behavior Rules */}
        <div className="lg:col-span-5 flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-4 overflow-y-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
              <Bot className="h-4 w-4" />
              <span>Quy tắc hành vi ({behavior.rules.length})</span>
            </div>
            <div className="flex items-center gap-1">
              <select
                id="add-behavior-select"
                defaultValue="follow"
                className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px]"
              >
                {ALL_ACTIONS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  const sel = document.getElementById(
                    'add-behavior-select'
                  ) as HTMLSelectElement | null;
                  if (sel) addRule(sel.value as BehaviorActionType);
                }}
                className="flex items-center gap-1 rounded bg-emerald-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Thêm</span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {behavior.rules.map((rule) => (
              <div
                key={rule.id}
                className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 text-xs space-y-2"
              >
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 font-mono font-semibold text-slate-100 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rule.enabled}
                      onChange={(e) => updateRule(rule.id, { enabled: e.target.checked })}
                      className="accent-emerald-500"
                    />
                    <span className="uppercase">{rule.action}</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-400">Weight:</span>
                    <input
                      type="number"
                      min={0}
                      max={200}
                      value={rule.weight}
                      onChange={(e) => updateRule(rule.id, { weight: Number(e.target.value) })}
                      className="w-16 rounded border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => deleteRule(rule.id)}
                      className="text-slate-500 hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-400">
                  <div className="flex items-center gap-1">
                    <span>MaxHunger:</span>
                    <input
                      type="number"
                      placeholder="-"
                      value={rule.maxHunger ?? ''}
                      onChange={(e) =>
                        updateRule(rule.id, {
                          maxHunger: e.target.value ? Number(e.target.value) : undefined,
                        })
                      }
                      className="w-14 rounded border border-slate-800 bg-slate-900 px-1.5 py-0.5 font-mono text-slate-200"
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <span>MaxEnergy:</span>
                    <input
                      type="number"
                      placeholder="-"
                      value={rule.maxEnergy ?? ''}
                      onChange={(e) =>
                        updateRule(rule.id, {
                          maxEnergy: e.target.value ? Number(e.target.value) : undefined,
                        })
                      }
                      className="w-14 rounded border border-slate-800 bg-slate-900 px-1.5 py-0.5 font-mono text-slate-200"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Live Utility AI Evaluator */}
        <div className="lg:col-span-3 flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-4 overflow-y-auto">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-300">
            <Brain className="h-4 w-4" />
            <span>Kiểm thử Utility AI</span>
          </div>

          <div className="space-y-2 text-xs">
            <div>
              <div className="flex justify-between text-[11px]">
                <span>Hunger</span>
                <span className="font-mono text-amber-300">{testStats.hunger}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={testStats.hunger}
                onChange={(e) =>
                  setTestStats((s) => ({ ...s, hunger: Number(e.target.value) }))
                }
                className="w-full accent-amber-500"
              />
            </div>
            <div>
              <div className="flex justify-between text-[11px]">
                <span>Energy</span>
                <span className="font-mono text-sky-300">{testStats.energy}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={testStats.energy}
                onChange={(e) =>
                  setTestStats((s) => ({ ...s, energy: Number(e.target.value) }))
                }
                className="w-full accent-sky-500"
              />
            </div>
            <div>
              <div className="flex justify-between text-[11px]">
                <span>Happiness</span>
                <span className="font-mono text-pink-300">{testStats.happiness}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={testStats.happiness}
                onChange={(e) =>
                  setTestStats((s) => ({ ...s, happiness: Number(e.target.value) }))
                }
                className="w-full accent-pink-500"
              />
            </div>
            <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={hasNearbyDragon}
                onChange={(e) => setHasNearbyDragon(e.target.checked)}
                className="accent-purple-500"
              />
              <span>Có rồng khác ở gần</span>
            </label>
          </div>

          <div className="border-t border-slate-800 pt-2 space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-300">Điểm ưu tiên (Utility):</div>
            {liveScores.map((item, idx) => (
              <div
                key={item.action}
                className={`rounded border px-2 py-1.5 text-[11px] ${
                  idx === 0
                    ? 'border-purple-500/50 bg-purple-500/15 text-purple-200'
                    : 'border-slate-800 bg-slate-950/60 text-slate-300'
                }`}
              >
                <div className="flex justify-between font-mono font-semibold">
                  <span className="uppercase">{item.action}</span>
                  <span>{item.score}</span>
                </div>
                <div className="text-[10px] text-slate-400 truncate">{item.reason}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
