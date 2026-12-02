import Phaser from 'phaser';
import { IslandId } from '../config/islands.config';

export const EventBus = new Phaser.Events.EventEmitter();

export const GAME_EVENTS = {
  SWITCH_ISLAND: 'switch-island',
  ISLAND_CHANGED: 'island-changed',
  TOGGLE_DEBUG: 'toggle-debug',
  DEBUG_STATE_CHANGED: 'debug-state-changed',
  CAMERA_RESET: 'camera-reset',
  SCENE_READY: 'scene-ready',
  DRAGON_SET_STATE: 'dragon-set-state',
  DRAGON_FEED: 'dragon-feed',
  DRAGON_STATUS_UPDATE: 'dragon-status-update',
  STUDIO_HOT_RELOAD: 'studio-hot-reload',
} as const;

export type PeacefulDragonState = 'WALK' | 'FLY' | 'HUNGRY' | 'FULL';

export interface DragonStatusPayload {
  name: string;
  state: PeacefulDragonState;
  hunger: number;
}

export interface SwitchIslandPayload {
  islandId: IslandId;
}
