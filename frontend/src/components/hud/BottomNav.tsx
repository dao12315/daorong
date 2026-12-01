import { useGameStore } from '../../store/useGameStore';
import { BottomNavIcon } from './PixelIcons';

type NavKey = 'map' | 'dragons' | 'breeding' | 'inventory' | 'battle' | 'quest';

const NAV_ITEMS: Array<{ key: NavKey; label: string }> = [
  { key: 'map', label: 'Map' },
  { key: 'dragons', label: 'Dragons' },
  { key: 'breeding', label: 'Breeding' },
  { key: 'inventory', label: 'Inventory' },
  { key: 'battle', label: 'Battle' },
  { key: 'quest', label: 'Quest' },
];

export function BottomNav() {
  const { hudTheme, setWorldMapOpen, showToast } = useGameStore();
  const isWood = hudTheme === 'wood';
  const panelClass = isWood ? 'pixel-panel-wood' : 'pixel-panel-dark';

  const handleClick = (item: { key: NavKey; label: string }) => {
    if (item.key === 'map') {
      setWorldMapOpen(true);
      return;
    }
    showToast(`${item.label}: Sẽ mở ở giai đoạn tiếp theo`);
  };

  return (
    <nav className="pointer-events-none fixed bottom-2 left-0 right-0 z-30 flex justify-center px-2 sm:bottom-3">
      <div
        className={`${panelClass} pointer-events-auto relative flex items-center gap-1 sm:gap-2 rounded-xl px-2 py-1.5 sm:px-3.5 sm:py-2`}
      >
        {/* Gold corner rivets in Warm Wood mode matching Reference 01 */}
        {isWood && (
          <>
            <span className="pointer-events-none absolute -top-1 -left-1 h-2.5 w-2.5 rounded-xs border border-[#3d230d] bg-[#f5c542]" />
            <span className="pointer-events-none absolute -top-1 -right-1 h-2.5 w-2.5 rounded-xs border border-[#3d230d] bg-[#f5c542]" />
            <span className="pointer-events-none absolute -bottom-1 -left-1 h-2.5 w-2.5 rounded-xs border border-[#3d230d] bg-[#f5c542]" />
            <span className="pointer-events-none absolute -bottom-1 -right-1 h-2.5 w-2.5 rounded-xs border border-[#3d230d] bg-[#f5c542]" />
          </>
        )}

        {NAV_ITEMS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => handleClick(item)}
            className="group relative flex flex-col items-center justify-center transition-transform cursor-pointer active:scale-95 hover:-translate-y-0.5"
          >
            {/* Square framed slot matching Reference 01, or clean icon slot matching Reference 02 */}
            <div
              className={`relative flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-lg transition-colors ${
                isWood
                  ? 'border-2 border-[#a87522] bg-gradient-to-b from-[#4a2c14] to-[#2e1a0b] shadow-inner group-hover:border-[#fde047]'
                  : 'border border-transparent bg-white/5 group-hover:border-amber-400/50 group-hover:bg-white/10'
              }`}
            >
              <BottomNavIcon id={item.key} className="h-7 w-7 sm:h-9 sm:w-9" />

              {/* Red exclamation badge on Quest matching Reference 02 */}
              {item.key === 'quest' && !isWood && (
                <span className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-black bg-red-600 font-pixel text-[8px] font-bold text-white">
                  !
                </span>
              )}
            </div>

            <span className="mt-0.5 font-pixel text-[9px] sm:text-[10px] tracking-tight text-amber-50 drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
              {item.label}
            </span>
          </button>
        ))}
      </div>
    </nav>
  );
}
