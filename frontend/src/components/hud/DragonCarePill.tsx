import { useEffect, useState } from 'react';
import { DragonStatusPayload, EventBus, GAME_EVENTS, PeacefulDragonState } from '../../game/EventBus';
import { useGameStore } from '../../store/useGameStore';

const STATE_LABELS: Record<PeacefulDragonState, string> = {
  WALK: 'Đi dạo',
  FLY: 'Bay lượn',
  HUNGRY: 'Đang đói',
  FULL: 'No nê',
};

export function DragonCarePill() {
  const { currentIslandId, hudTheme } = useGameStore();
  const [status, setStatus] = useState<DragonStatusPayload>({
    name: 'Ember',
    state: 'WALK',
    hunger: 78,
  });

  useEffect(() => {
    const onUpdate = (payload: DragonStatusPayload) => {
      setStatus(payload);
    };
    EventBus.on(GAME_EVENTS.DRAGON_STATUS_UPDATE, onUpdate);
    return () => {
      EventBus.off(GAME_EVENTS.DRAGON_STATUS_UPDATE, onUpdate);
    };
  }, []);

  if (currentIslandId !== 'dragon_haven') return null;

  const panelClass = hudTheme === 'wood' ? 'pixel-panel-wood' : 'pixel-panel-dark';

  return (
    <div
      className={`${panelClass} fixed left-2.5 bottom-[74px] sm:left-4 sm:bottom-11 z-20 flex flex-col gap-1.5 rounded-xl px-2.5 py-2 sm:px-3`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <span className="text-sm leading-none">🐉</span>
          <span className="font-fantasy text-xs font-bold text-[#fde68a]">{status.name}</span>
          <span className="rounded bg-black/40 px-1.5 py-0.5 font-pixel text-[9px] text-emerald-300">
            {STATE_LABELS[status.state]}
          </span>
        </div>
        <span className="font-pixel text-[9px] text-amber-200">No: {status.hunger}%</span>
      </div>

      {/* Gentle 1-click animation switcher */}
      <div className="flex items-center gap-1">
        {(
          [
            { key: 'WALK', label: 'Đi' },
            { key: 'FLY', label: 'Bay' },
            { key: 'HUNGRY', label: 'Đói' },
          ] as Array<{ key: PeacefulDragonState; label: string }>
        ).map((btn) => (
          <button
            key={btn.key}
            type="button"
            onClick={() => EventBus.emit(GAME_EVENTS.DRAGON_SET_STATE, btn.key)}
            className={`rounded border px-2 py-0.5 font-pixel text-[9px] transition-colors cursor-pointer ${
              status.state === btn.key
                ? 'border-yellow-300 bg-amber-500/35 text-yellow-100'
                : 'border-amber-500/30 bg-black/35 text-amber-100/85 hover:bg-white/10'
            }`}
          >
            {btn.label}
          </button>
        ))}

        <button
          type="button"
          onClick={() => EventBus.emit(GAME_EVENTS.DRAGON_FEED)}
          className={`rounded border px-2 py-0.5 font-pixel text-[9px] transition-colors cursor-pointer ${
            status.state === 'FULL'
              ? 'border-emerald-300 bg-emerald-600/45 text-emerald-100'
              : 'border-emerald-400/50 bg-emerald-950/60 text-emerald-200 hover:bg-emerald-800/60'
          }`}
        >
          🍓 Cho ăn (No)
        </button>
      </div>
    </div>
  );
}
