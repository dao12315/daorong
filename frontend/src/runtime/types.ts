import type { IslandId } from '../config/islands.config';

export type ElementType =
  | 'fire'
  | 'water'
  | 'nature'
  | 'ice'
  | 'electric'
  | 'earth'
  | 'wind'
  | 'light'
  | 'shadow'
  | 'arcane';

export type AnimationCategory =
  | 'basic'
  | 'locomotion'
  | 'living'
  | 'emotion'
  | 'interaction'
  | 'skill'
  | 'custom';

export type StandardAnimationKey =
  | 'idle'
  | 'walking'
  | 'running'
  | 'turning'
  | 'flying'
  | 'flying_fast'
  | 'takeoff'
  | 'landing'
  | 'eating'
  | 'drinking'
  | 'sleeping'
  | 'waking_up'
  | 'happy'
  | 'sad'
  | 'angry'
  | 'curious'
  | 'scared'
  | 'petting'
  | 'following'
  | 'playing'
  | 'reacting'
  | 'attacking'
  | 'breathing_fire'
  | 'casting_magic';

export type AssetFormat = 'png' | 'webp' | 'spritesheet';

export interface AssetRecord {
  id: string;
  speciesId: string;
  name: string;
  format: AssetFormat;
  /** Data URL or public asset URL (e.g. /assets/dragons/fire_dragon_sheet.png) */
  src: string;
  width: number;
  height: number;
  frameWidth: number;
  frameHeight: number;
  cols: number;
  rows: number;
  totalFrames: number;
  hasAlpha: boolean;
  byteSize: number;
  createdAt: string;
}

export interface SpriteFrameRef {
  /** Frame index inside the spritesheet (0-based) */
  sheetIndex: number;
  assetId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Optional per-frame duration override in ms */
  durationMs?: number;
}

export interface FrameEvent {
  id: string;
  frameOrderIndex: number;
  type: 'sound' | 'particle' | 'callback' | 'state_hint';
  payload: string;
}

export interface AnimationClip {
  id: string;
  name: StandardAnimationKey | string;
  displayName: string;
  category: AnimationCategory;
  assetId: string;
  frames: SpriteFrameRef[];
  fps: number;
  loop: boolean;
  reverse: boolean;
  playbackSpeed: number;
  fallbackAnimationId?: string;
  events: FrameEvent[];
}

export interface DragonStateDef {
  id: string;
  name: string;
  animationId: string;
  priority: number;
  interruptible: boolean;
  loop: boolean;
  minDurationSec: number;
  maxDurationSec: number;
  color: string;
}

export type TransitionConditionType =
  | 'timer'
  | 'stat_below'
  | 'stat_above'
  | 'interaction'
  | 'movement_start'
  | 'movement_stop'
  | 'manual';

export interface StateTransitionRule {
  id: string;
  fromStateId: string;
  toStateId: string;
  conditionType: TransitionConditionType;
  conditionKey?: string;
  conditionValue?: number | string;
  priority: number;
}

export interface MovementConfig {
  walkSpeed: number;
  runSpeed: number;
  flySpeed: number;
  acceleration: number;
  deceleration: number;
  wanderRadius: number;
  minPauseSec: number;
  maxPauseSec: number;
  canFly: boolean;
  avoidObstacles: boolean;
  spriteScale: number;
  originY: number;
}

export interface PersonalityProfile {
  curiosity: number;
  playfulness: number;
  laziness: number;
  aggression: number;
  shyness: number;
}

export type BehaviorActionType =
  | 'wander'
  | 'idle'
  | 'explore'
  | 'eat'
  | 'sleep'
  | 'play'
  | 'follow'
  | 'react'
  | 'avoid';

export interface BehaviorRule {
  id: string;
  action: BehaviorActionType;
  weight: number;
  enabled: boolean;
  minHunger?: number;
  maxHunger?: number;
  minEnergy?: number;
  maxEnergy?: number;
  minHappiness?: number;
}

export interface BehaviorConfig {
  defaultPersonality: PersonalityProfile;
  rules: BehaviorRule[];
  hungerDecayPerMin: number;
  energyDecayPerMin: number;
  happinessDecayPerMin: number;
}

export interface DragonSpecies {
  id: string;
  name: string;
  element: ElementType;
  description: string;
  avatarSrc: string;
  spriteSheetAssetId: string | null;
  animations: AnimationClip[];
  states: DragonStateDef[];
  transitions: StateTransitionRule[];
  movement: MovementConfig;
  behavior: BehaviorConfig;
  version: string;
  createdAt: string;
  updatedAt: string;
}

export interface DragonStats {
  hunger: number;
  energy: number;
  happiness: number;
}

export interface DragonInstanceData {
  instanceId: string;
  speciesId: string;
  nickname: string;
  islandId: IslandId;
  position: { x: number; y: number };
  currentStateId: string;
  stats: DragonStats;
  personality: PersonalityProfile;
  scale: number;
}

export interface IslandObstacleTile {
  gridX: number;
  gridY: number;
  label?: string;
}

export interface IslandSpawnRule {
  speciesId: string;
  count: number;
}

export interface IslandStudioConfig {
  islandId: IslandId;
  walkableMinX: number;
  walkableMaxX: number;
  walkableMinY: number;
  walkableMaxY: number;
  blockedTiles: IslandObstacleTile[];
  spawns: IslandSpawnRule[];
  behaviorModifiers: {
    activityMultiplier: number;
    allowFlying: boolean;
  };
}

export interface DASProjectManifest {
  schemaVersion: number;
  exportedAt: string;
  species: DragonSpecies[];
  assets: AssetRecord[];
  islandConfigs: Record<string, IslandStudioConfig>;
}

export type StudioModuleKey =
  | 'dashboard'
  | 'library'
  | 'assets'
  | 'animation'
  | 'states'
  | 'movement'
  | 'behavior'
  | 'simulator'
  | 'export';
