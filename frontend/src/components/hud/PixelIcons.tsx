import { IslandId } from '../../config/islands.config';

export function GoldCoinIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges">
      <rect x="4" y="1" width="8" height="14" fill="#1d1924" />
      <rect x="2" y="3" width="12" height="10" fill="#1d1924" />
      <rect x="4" y="2" width="8" height="12" fill="#d99e26" />
      <rect x="3" y="4" width="10" height="8" fill="#f5c542" />
      <rect x="6" y="4" width="4" height="8" fill="#fde047" />
      <rect x="7" y="5" width="2" height="6" fill="#b45309" />
    </svg>
  );
}

export function GemIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges">
      <polygon points="4,2 12,2 15,6 8,14 1,6" fill="#1d1924" />
      <polygon points="5,3 11,3 13,6 8,12 3,6" fill="#0284c7" />
      <polygon points="5,3 11,3 10,6 6,6" fill="#7dd3fc" />
      <polygon points="6,6 10,6 8,12" fill="#38bdf8" />
    </svg>
  );
}

export function BottomNavIcon({
  id,
  className = 'w-7 h-7',
}: {
  id: 'map' | 'dragons' | 'breeding' | 'inventory' | 'battle' | 'quest';
  className?: string;
}) {
  switch (id) {
    case 'map':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges">
          <rect x="1" y="2" width="14" height="12" fill="#1d1924" />
          <rect x="2" y="3" width="4" height="10" fill="#e6c88a" />
          <rect x="6" y="3" width="4" height="10" fill="#cfa968" />
          <rect x="10" y="3" width="4" height="10" fill="#e6c88a" />
          <rect x="4" y="6" width="2" height="2" fill="#dc2626" />
          <rect x="6" y="8" width="4" height="1" fill="#78350f" />
          <rect x="11" y="5" width="2" height="2" fill="#16a34a" />
        </svg>
      );
    case 'dragons':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges">
          <rect x="5" y="1" width="6" height="14" fill="#1d1924" />
          <rect x="3" y="4" width="10" height="9" fill="#1d1924" />
          <rect x="5" y="2" width="6" height="12" fill="#ea580c" />
          <rect x="4" y="5" width="8" height="7" fill="#f97316" />
          <rect x="6" y="4" width="3" height="4" fill="#fdba74" />
          <rect x="5" y="9" width="2" height="2" fill="#fde047" />
          <rect x="9" y="7" width="2" height="2" fill="#fde047" />
        </svg>
      );
    case 'breeding':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges">
          <rect x="2" y="2" width="5" height="5" fill="#e11d48" />
          <rect x="9" y="2" width="5" height="5" fill="#e11d48" />
          <rect x="3" y="4" width="10" height="4" fill="#f43f5e" />
          <rect x="5" y="8" width="6" height="2" fill="#e11d48" />
          <rect x="7" y="10" width="2" height="1" fill="#be123c" />
          <rect x="3" y="11" width="10" height="4" fill="#784f2a" />
          <rect x="4" y="12" width="8" height="2" fill="#a67442" />
        </svg>
      );
    case 'inventory':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges">
          <rect x="5" y="1" width="6" height="3" fill="#78350f" />
          <rect x="2" y="4" width="12" height="11" fill="#1d1924" />
          <rect x="3" y="5" width="10" height="9" fill="#92400e" />
          <rect x="3" y="5" width="10" height="4" fill="#b45309" />
          <rect x="6" y="8" width="4" height="3" fill="#facc15" />
        </svg>
      );
    case 'battle':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges">
          <rect x="2" y="2" width="3" height="3" fill="#e2e8f0" />
          <rect x="4" y="4" width="3" height="3" fill="#cbd5e1" />
          <rect x="11" y="2" width="3" height="3" fill="#e2e8f0" />
          <rect x="9" y="4" width="3" height="3" fill="#cbd5e1" />
          <rect x="6" y="6" width="4" height="4" fill="#94a3b8" />
          <rect x="3" y="10" width="4" height="2" fill="#d97706" />
          <rect x="9" y="10" width="4" height="2" fill="#d97706" />
          <rect x="2" y="12" width="2" height="2" fill="#78350f" />
          <rect x="12" y="12" width="2" height="2" fill="#78350f" />
        </svg>
      );
    case 'quest':
      return (
        <svg viewBox="0 0 16 16" className={className} shapeRendering="crispEdges">
          <rect x="3" y="1" width="10" height="14" fill="#1d1924" />
          <rect x="4" y="2" width="8" height="12" fill="#fef3c7" />
          <rect x="3" y="2" width="10" height="2" fill="#d97706" />
          <rect x="3" y="12" width="10" height="2" fill="#d97706" />
          <rect x="5" y="5" width="6" height="1" fill="#78350f" />
          <rect x="5" y="7" width="5" height="1" fill="#78350f" />
          <rect x="5" y="9" width="6" height="1" fill="#78350f" />
        </svg>
      );
  }
}

export function MiniIslandThumb({ islandId }: { islandId: IslandId }) {
  switch (islandId) {
    case 'dragon_haven':
      return (
        <svg viewBox="0 0 64 52" className="w-full h-full" shapeRendering="crispEdges">
          <polygon points="8,24 32,14 56,24 32,34" fill="#6CC24A" stroke="#1d1924" strokeWidth="2" />
          <polygon points="8,24 32,34 32,46 14,38" fill="#6B4229" stroke="#1d1924" strokeWidth="2" />
          <polygon points="56,24 32,34 32,46 50,38" fill="#4A2C1A" stroke="#1d1924" strokeWidth="2" />
          <rect x="25" y="11" width="14" height="10" fill="#a35433" stroke="#1d1924" strokeWidth="1.5" />
          <rect x="28" y="16" width="8" height="6" fill="#fde047" />
          <circle cx="17" cy="21" r="5" fill="#4ba342" stroke="#1d1924" strokeWidth="1.5" />
          <circle cx="46" cy="21" r="5" fill="#4ba342" stroke="#1d1924" strokeWidth="1.5" />
        </svg>
      );
    case 'breeding_isle':
      return (
        <svg viewBox="0 0 64 52" className="w-full h-full" shapeRendering="crispEdges">
          <polygon points="8,24 32,14 56,24 32,34" fill="#52C7A3" stroke="#1d1924" strokeWidth="2" />
          <polygon points="8,24 32,34 32,46 14,38" fill="#594669" stroke="#1d1924" strokeWidth="2" />
          <polygon points="56,24 32,34 32,46 50,38" fill="#3B2C47" stroke="#1d1924" strokeWidth="2" />
          <polygon points="20,22 24,8 28,22" fill="#e86ad8" stroke="#1d1924" strokeWidth="1.5" />
          <polygon points="36,22 42,6 47,22" fill="#9e4ce6" stroke="#1d1924" strokeWidth="1.5" />
          <rect x="28" y="23" width="8" height="4" fill="#a67442" />
        </svg>
      );
    case 'evolution_peak':
      return (
        <svg viewBox="0 0 64 52" className="w-full h-full" shapeRendering="crispEdges">
          <polygon points="8,26 32,16 56,26 32,36" fill="#D6C596" stroke="#1d1924" strokeWidth="2" />
          <polygon points="8,26 32,36 32,47 14,39" fill="#786847" stroke="#1d1924" strokeWidth="2" />
          <polygon points="56,26 32,36 32,47 50,39" fill="#54472F" stroke="#1d1924" strokeWidth="2" />
          <rect x="22" y="13" width="20" height="11" fill="#ede0b7" stroke="#1d1924" strokeWidth="1.5" />
          <polygon points="20,13 32,5 44,13" fill="#f5c542" stroke="#1d1924" strokeWidth="1.5" />
        </svg>
      );
    case 'ember_volcano':
      return (
        <svg viewBox="0 0 64 52" className="w-full h-full" shapeRendering="crispEdges">
          <polygon points="8,26 32,16 56,26 32,36" fill="#6E4B3A" stroke="#1d1924" strokeWidth="2" />
          <polygon points="8,26 32,36 32,48 14,39" fill="#291E24" stroke="#1d1924" strokeWidth="2" />
          <polygon points="56,26 32,36 32,48 50,39" fill="#171115" stroke="#1d1924" strokeWidth="2" />
          <polygon points="18,24 27,8 37,8 46,24" fill="#3b2c33" stroke="#1d1924" strokeWidth="1.5" />
          <rect x="27" y="7" width="10" height="3" fill="#ffd000" />
          <path d="M31 10 L28 24 M34 10 L38 25" stroke="#ff6a00" strokeWidth="2.5" />
        </svg>
      );
    case 'frost_sanctuary':
      return (
        <svg viewBox="0 0 64 52" className="w-full h-full" shapeRendering="crispEdges">
          <polygon points="8,26 32,16 56,26 32,36" fill="#E8F6FF" stroke="#1d1924" strokeWidth="2" />
          <polygon points="8,26 32,36 32,48 14,39" fill="#5693BA" stroke="#1d1924" strokeWidth="2" />
          <polygon points="56,26 32,36 32,48 50,39" fill="#36688A" stroke="#1d1924" strokeWidth="2" />
          <polygon points="16,24 23,7 30,24" fill="#b5e3fa" stroke="#1d1924" strokeWidth="1.5" />
          <polygon points="26,24 34,4 42,24" fill="#62b6e8" stroke="#1d1924" strokeWidth="1.5" />
          <polygon points="38,24 44,10 50,24" fill="#b5e3fa" stroke="#1d1924" strokeWidth="1.5" />
        </svg>
      );
    case 'ancient_forest':
      return (
        <svg viewBox="0 0 64 52" className="w-full h-full" shapeRendering="crispEdges">
          <polygon points="8,26 32,16 56,26 32,36" fill="#4C8C4A" stroke="#1d1924" strokeWidth="2" />
          <polygon points="8,26 32,36 32,48 14,39" fill="#453526" stroke="#1d1924" strokeWidth="2" />
          <polygon points="56,26 32,36 32,48 50,39" fill="#2B2016" stroke="#1d1924" strokeWidth="2" />
          <rect x="29" y="14" width="6" height="12" fill="#5c3c24" />
          <ellipse cx="32" cy="12" rx="16" ry="8" fill="#2f6e33" stroke="#1d1924" strokeWidth="1.5" />
          <line x1="20" y1="18" x2="20" y2="30" stroke="#56a34e" strokeWidth="2" />
          <line x1="44" y1="18" x2="44" y2="31" stroke="#56a34e" strokeWidth="2" />
        </svg>
      );
    case 'battle_arena':
      return (
        <svg viewBox="0 0 64 52" className="w-full h-full" shapeRendering="crispEdges">
          <polygon points="8,26 32,16 56,26 32,36" fill="#B9B09E" stroke="#1d1924" strokeWidth="2" />
          <polygon points="8,26 32,36 32,47 14,39" fill="#615A50" stroke="#1d1924" strokeWidth="2" />
          <polygon points="56,26 32,36 32,47 50,39" fill="#423D36" stroke="#1d1924" strokeWidth="2" />
          <ellipse cx="32" cy="20" rx="16" ry="8" fill="#9c9382" stroke="#1d1924" strokeWidth="1.5" />
          <ellipse cx="32" cy="21" rx="11" ry="5" fill="#d1c8b6" />
          <rect x="16" y="10" width="3" height="8" fill="#ef4444" />
          <rect x="45" y="10" width="3" height="8" fill="#3b82f6" />
        </svg>
      );
    case 'sky_expedition':
      return (
        <svg viewBox="0 0 64 52" className="w-full h-full" shapeRendering="crispEdges">
          <polygon points="8,26 32,16 56,26 32,36" fill="#A67C52" stroke="#1d1924" strokeWidth="2" />
          <polygon points="8,26 32,36 32,47 14,39" fill="#594D41" stroke="#1d1924" strokeWidth="2" />
          <polygon points="56,26 32,36 32,47 50,39" fill="#383028" stroke="#1d1924" strokeWidth="2" />
          <ellipse cx="32" cy="11" rx="13" ry="6" fill="#f5deb3" stroke="#1d1924" strokeWidth="1.5" />
          <rect x="26" y="19" width="12" height="5" fill="#8f5d35" stroke="#1d1924" strokeWidth="1" />
          <line x1="32" y1="17" x2="32" y2="25" stroke="#4a331e" strokeWidth="1.5" />
        </svg>
      );
    case 'dragon_treasury':
      return (
        <svg viewBox="0 0 64 52" className="w-full h-full" shapeRendering="crispEdges">
          <polygon points="8,26 32,16 56,26 32,36" fill="#4F4A59" stroke="#d9a441" strokeWidth="2" />
          <polygon points="8,26 32,36 32,47 14,39" fill="#342E3B" stroke="#1d1924" strokeWidth="2" />
          <polygon points="56,26 32,36 32,47 50,39" fill="#1F1B24" stroke="#1d1924" strokeWidth="2" />
          <rect x="23" y="10" width="18" height="14" fill="#d9a441" stroke="#1d1924" strokeWidth="1.5" />
          <rect x="28" y="14" width="8" height="10" fill="#221d2b" />
          <circle cx="19" cy="24" r="4" fill="#f5c542" />
          <circle cx="45" cy="24" r="4" fill="#f5c542" />
        </svg>
      );
  }
}
