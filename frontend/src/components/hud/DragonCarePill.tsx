import { useEffect, useState } from 'react';
import { DragonStatusPayload, EventBus, GAME_EVENTS } from '../../game/EventBus';
import { useGameStore } from '../../store/useGameStore';

type DragonIdKey = 'ember_pup' | 'aqua_sprout';

const ACTIONS: Array<{ key: string; label: string }> = [
  { key: 'idle', label: 'Idle' },
  { key: 'walk', label: 'Walk' },
  { key: 'takeoff', label: 'Takeoff' },
  { key: 'fly_move', label: 'Fly' },
  { key: 'land', label: 'Land' },
  { key: 'happy', label: 'Happy' },
  { key: 'eat', label: 'Eat' },
];

export function DragonCarePill() {
  const { currentIslandId, hudTheme } = useGameStore();
  const [selectedId, setSelectedId] = useState<DragonIdKey>('ember_pup');
  const [statuses, setStatuses] = useState<Record<DragonIdKey, DragonStatusPayload>>({
    ember_pup: { id: 'ember_pup', name: 'Ember Pup', anim: 'walk', view: 'front', facing: 'SE' },
    aqua_sprout: { id: 'aqua_sprout', name: 'Aqua Sprout', anim: 'idle', view: 'front', facing: 'SE' },
  });

  useEffect(() => {
    const onUpdate = (payload: DragonStatusPayload) => {
      if (!payload?.id) return;
      setStatuses((prev) => ({ ...prev, [payload.id]: payload }));
    };
    EventBus.on(GAME_EVENTS.DRAGON_STATUS_UPDATE, onUpdate);
    return () => {
      EventBus.off(GAME_EVENTS.DRAGON_STATUS_UPDATE, onUpdate);
    };
  }, []);

  if (currentIslandId !== 'dragon_haven') return null;

  const panelClass = hudTheme === 'wood' ? 'pixel-panel-wood' : 'pixel-panel-dark';
  const cur = statuses[selectedId];

  return (
    <div
      className={`${panelClass} fixed left-2.5 bottom-[74px] sm:left-4 sm:bottom-11 z-20 flex flex-col gap-1.5 rounded-xl px-2.5 py-2 sm:px-3 max-w-[315px]`}
    >
      {/* Species Selector Tabs */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setSelectedId('ember_pup')}
            className={`rounded-md border px-2 py-0.5 font-pixel text-[10px] cursor-pointer ${
              selectedId === 'ember_pup'
                ? 'border-orange-300 bg-orange-600/45 text-white'
                : 'border-amber-500/25 bg-black/35 text-amber-100/75'
            }`}
          >
            🔥 Ember Pup
          </button>
          <button
            type="button"
            onClick={() => setSelectedId('aqua_sprout')}
            className={`rounded-md border px-2 py-0.5 font-pixel text-[10px] cursor-pointer ${
              selectedId === 'aqua_sprout'
                ? 'border-sky-300 bg-sky-600/45 text-white'
                : 'border-amber-500/25 bg-black/35 text-amber-100/75'
            }`}
          >
            💧 Aqua Sprout
          </button>
        </div>

        <span className="rounded bg-black/45 px-1.5 py-0.5 font-pixel text-[9px] text-emerald-300">
          {cur.facing} ({cur.view})
        </span>
      </div>

      {/* Animation trigger buttons */}
      <div className="flex flex-wrap items-center gap-1">
        {ACTIONS.map((act) => (
          <button
            key={act.key}
            type="button"
            onClick={() =>
              EventBus.emit(GAME_EVENTS.DRAGON_SET_STATE, {
                id: selectedId,
                action: act.key,
              })
            }
            className={`rounded border px-1.5 py-0.5 font-pixel text-[9px] transition-colors cursor-pointer ${
              cur.anim === act.key
                ? 'border-yellow-300 bg-amber-500/40 text-yellow-100'
                : 'border-amber-500/30 bg-black/35 text-amber-100/85 hover:bg-white/10'
            }`}
          >
            {act.label}
          </button>
        ))}
      </div>
    </div>
  );
}
