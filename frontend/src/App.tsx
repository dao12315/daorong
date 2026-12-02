import { useEffect } from 'react';
import { PhaserGame } from './game/PhaserGame';
import { TopHeader } from './components/hud/TopHeader';
import { IslandInfoPill } from './components/hud/IslandInfoPill';
import { BottomNav } from './components/hud/BottomNav';
import { DragonCarePill } from './components/hud/DragonCarePill';
import { WorldMapModal } from './components/modals/WorldMapModal';
import { IslandDetailModal } from './components/modals/IslandDetailModal';
import { SettingsModal } from './components/modals/SettingsModal';
import { DragonStudioApp } from './studio/DragonStudioApp';
import { useStudioStore } from './studio/store/useStudioStore';
import { useGameStore } from './store/useGameStore';
import { ISLANDS_BY_ID } from './config/islands.config';

export function App() {
  const { toastMessage, clearToast, transitioningTo } = useGameStore();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('studio') === '1' || window.location.hash === '#studio') {
      useStudioStore.getState().openStudio();
    }
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => {
      clearToast();
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage, clearToast]);

  return (
    <div className="relative h-screen w-screen overflow-hidden select-none">
      {/* Phaser 3 Isometric Canvas (>= 80% unobstructed viewport) */}
      <PhaserGame />

      {/* Responsive HUD Overlay */}
      <TopHeader />
      <IslandInfoPill />
      <DragonCarePill />
      <BottomNav />

      {/* Subtle controls hint on bottom-left desktop */}
      <div className="pointer-events-none fixed bottom-3 left-4 z-20 hidden lg:flex items-center gap-2 rounded-lg border border-amber-500/30 bg-black/45 px-2.5 py-1 text-[10px] font-pixel text-amber-100/80 backdrop-blur-xs">
        <span>Kéo: Di chuyển</span>
        <span>•</span>
        <span>Cuộn: Zoom</span>
        <span>•</span>
        <span>Phím D: Lưới Debug</span>
      </div>

      {/* Modals */}
      <WorldMapModal />
      <IslandDetailModal />
      <SettingsModal />

      {/* Admin / Developer: Dragon Animation Studio */}
      <DragonStudioApp />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="pointer-events-none fixed top-20 left-1/2 z-[60] -translate-x-1/2 px-4">
          <div className="pixel-panel-dark rounded-xl px-4 py-2 text-center font-pixel text-xs text-amber-100 shadow-2xl">
            {toastMessage}
          </div>
        </div>
      )}

      {/* Smooth Cloud / Fade Transition between Islands */}
      <div
        className={`pointer-events-none fixed inset-0 z-[70] flex items-center justify-center bg-sky-200/90 backdrop-blur-md transition-opacity duration-300 ${
          transitioningTo ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {transitioningTo && (
          <div className="pixel-panel-dark rounded-2xl px-6 py-4 text-center shadow-2xl">
            <div className="text-2xl mb-1">{ISLANDS_BY_ID[transitioningTo].resource.emoji}</div>
            <div className="font-fantasy text-lg font-extrabold text-[#fde68a]">
              Đang bay tới {ISLANDS_BY_ID[transitioningTo].name}...
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
