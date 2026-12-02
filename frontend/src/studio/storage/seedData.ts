import { ISLANDS_CONFIG, WALKABLE_MAX, WALKABLE_MIN } from '../../config/islands.config';
import type {
  AnimationClip,
  AssetRecord,
  BehaviorConfig,
  DragonSpecies,
  DragonStateDef,
  ElementType,
  IslandStudioConfig,
  MovementConfig,
  SpriteFrameRef,
  StateTransitionRule,
} from '../../runtime/types';

export const DEFAULT_MOVEMENT_CONFIG: MovementConfig = {
  walkSpeed: 0.76,
  runSpeed: 1.45,
  flySpeed: 1.05,
  acceleration: 4.5,
  deceleration: 5.0,
  wanderRadius: 5,
  minPauseSec: 1.5,
  maxPauseSec: 3.5,
  canFly: true,
  avoidObstacles: true,
  spriteScale: 0.67,
  originY: 0.91,
};

export const DEFAULT_BEHAVIOR_CONFIG: BehaviorConfig = {
  defaultPersonality: {
    curiosity: 65,
    playfulness: 70,
    laziness: 30,
    aggression: 15,
    shyness: 20,
  },
  rules: [
    { id: 'rule_wander', action: 'wander', weight: 45, enabled: true },
    { id: 'rule_idle', action: 'idle', weight: 25, enabled: true },
    { id: 'rule_explore', action: 'explore', weight: 20, enabled: true, minEnergy: 30 },
    { id: 'rule_eat', action: 'eat', weight: 80, enabled: true, maxHunger: 35 },
    { id: 'rule_sleep', action: 'sleep', weight: 75, enabled: true, maxEnergy: 25 },
    { id: 'rule_play', action: 'play', weight: 30, enabled: true, minEnergy: 40 },
    { id: 'rule_react', action: 'react', weight: 90, enabled: true },
  ],
  hungerDecayPerMin: 2.5,
  energyDecayPerMin: 1.8,
  happinessDecayPerMin: 1.2,
};

function buildSheetFrames(
  assetId: string,
  startIdx: number,
  endIdx: number,
  cols: number,
  frameWidth: number,
  frameHeight: number
): SpriteFrameRef[] {
  const frames: SpriteFrameRef[] = [];
  for (let i = startIdx; i <= endIdx; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    frames.push({
      sheetIndex: i,
      assetId,
      x: col * frameWidth,
      y: row * frameHeight,
      width: frameWidth,
      height: frameHeight,
    });
  }
  return frames;
}

export function createBlankSpecies(params: {
  id: string;
  name: string;
  element: ElementType;
  description?: string;
}): DragonSpecies {
  const now = new Date().toISOString();
  return {
    id: params.id,
    name: params.name,
    element: params.element,
    description: params.description ?? '',
    avatarSrc: '',
    spriteSheetAssetId: null,
    animations: [],
    states: [
      {
        id: 'state_idle',
        name: 'IDLE',
        animationId: '',
        priority: 1,
        interruptible: true,
        loop: true,
        minDurationSec: 2,
        maxDurationSec: 5,
        color: '#38bdf8',
      },
    ],
    transitions: [],
    movement: { ...DEFAULT_MOVEMENT_CONFIG },
    behavior: {
      ...DEFAULT_BEHAVIOR_CONFIG,
      defaultPersonality: { ...DEFAULT_BEHAVIOR_CONFIG.defaultPersonality },
      rules: DEFAULT_BEHAVIOR_CONFIG.rules.map((r) => ({ ...r })),
    },
    version: '1.0.0',
    createdAt: now,
    updatedAt: now,
  };
}

export function createSeedAssets(): AssetRecord[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'asset_fire_dragon_sheet',
      speciesId: 'fire-dragon',
      name: 'fire_dragon_sheet.png',
      format: 'spritesheet',
      src: '/assets/dragons/fire_dragon_sheet.png',
      width: 3200,
      height: 640,
      frameWidth: 160,
      frameHeight: 160,
      cols: 20,
      rows: 4,
      totalFrames: 80,
      hasAlpha: true,
      byteSize: 0,
      createdAt: now,
    },
  ];
}

export function createSeedSpecies(): DragonSpecies[] {
  const now = new Date().toISOString();
  const assetId = 'asset_fire_dragon_sheet';

  const animations: AnimationClip[] = [
    {
      id: 'anim_fire_walk',
      name: 'walking',
      displayName: 'Walking',
      category: 'basic',
      assetId,
      frames: buildSheetFrames(assetId, 0, 19, 20, 160, 160),
      fps: 20,
      loop: true,
      reverse: false,
      playbackSpeed: 1,
      events: [],
    },
    {
      id: 'anim_fire_fly',
      name: 'flying',
      displayName: 'Flying',
      category: 'locomotion',
      assetId,
      frames: buildSheetFrames(assetId, 20, 39, 20, 160, 160),
      fps: 20,
      loop: true,
      reverse: false,
      playbackSpeed: 1,
      fallbackAnimationId: 'anim_fire_walk',
      events: [],
    },
    {
      id: 'anim_fire_hungry',
      name: 'eating',
      displayName: 'Hungry / Eating',
      category: 'living',
      assetId,
      frames: buildSheetFrames(assetId, 40, 59, 20, 160, 160),
      fps: 20,
      loop: true,
      reverse: false,
      playbackSpeed: 1,
      fallbackAnimationId: 'anim_fire_walk',
      events: [],
    },
    {
      id: 'anim_fire_full',
      name: 'happy',
      displayName: 'Happy / Full',
      category: 'emotion',
      assetId,
      frames: buildSheetFrames(assetId, 60, 79, 20, 160, 160),
      fps: 20,
      loop: true,
      reverse: false,
      playbackSpeed: 1,
      fallbackAnimationId: 'anim_fire_walk',
      events: [],
    },
  ];

  const states: DragonStateDef[] = [
    {
      id: 'state_idle',
      name: 'IDLE',
      animationId: 'anim_fire_walk',
      priority: 1,
      interruptible: true,
      loop: true,
      minDurationSec: 2,
      maxDurationSec: 4,
      color: '#38bdf8',
    },
    {
      id: 'state_walking',
      name: 'WALKING',
      animationId: 'anim_fire_walk',
      priority: 2,
      interruptible: true,
      loop: true,
      minDurationSec: 6,
      maxDurationSec: 11,
      color: '#22c55e',
    },
    {
      id: 'state_flying',
      name: 'FLYING',
      animationId: 'anim_fire_fly',
      priority: 3,
      interruptible: true,
      loop: true,
      minDurationSec: 6,
      maxDurationSec: 10,
      color: '#a855f7',
    },
    {
      id: 'state_hungry',
      name: 'HUNGRY',
      animationId: 'anim_fire_hungry',
      priority: 4,
      interruptible: true,
      loop: true,
      minDurationSec: 6,
      maxDurationSec: 9,
      color: '#f59e0b',
    },
    {
      id: 'state_happy',
      name: 'HAPPY',
      animationId: 'anim_fire_full',
      priority: 5,
      interruptible: false,
      loop: true,
      minDurationSec: 5,
      maxDurationSec: 8,
      color: '#ec4899',
    },
  ];

  const transitions: StateTransitionRule[] = [
    {
      id: 'tr_idle_walk',
      fromStateId: 'state_idle',
      toStateId: 'state_walking',
      conditionType: 'timer',
      priority: 1,
    },
    {
      id: 'tr_walk_idle',
      fromStateId: 'state_walking',
      toStateId: 'state_idle',
      conditionType: 'movement_stop',
      priority: 1,
    },
    {
      id: 'tr_any_hungry',
      fromStateId: 'state_idle',
      toStateId: 'state_hungry',
      conditionType: 'stat_below',
      conditionKey: 'hunger',
      conditionValue: 30,
      priority: 4,
    },
    {
      id: 'tr_hungry_happy',
      fromStateId: 'state_hungry',
      toStateId: 'state_happy',
      conditionType: 'interaction',
      conditionKey: 'feed',
      priority: 6,
    },
  ];

  return [
    {
      id: 'fire-dragon',
      name: 'Ember Fire Dragon',
      element: 'fire',
      description: 'Loài rồng lửa mặc định của Dragon Haven, sử dụng spritesheet 80 frames (160×160).',
      avatarSrc: '/assets/dragons/fire_dragon_sheet.png',
      spriteSheetAssetId: assetId,
      animations,
      states,
      transitions,
      movement: { ...DEFAULT_MOVEMENT_CONFIG },
      behavior: {
        ...DEFAULT_BEHAVIOR_CONFIG,
        defaultPersonality: { ...DEFAULT_BEHAVIOR_CONFIG.defaultPersonality },
        rules: DEFAULT_BEHAVIOR_CONFIG.rules.map((r) => ({ ...r })),
      },
      version: '1.0.0',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function createSeedIslandConfigs(): Record<string, IslandStudioConfig> {
  const result: Record<string, IslandStudioConfig> = {};
  for (const island of ISLANDS_CONFIG) {
    result[island.id] = {
      islandId: island.id,
      walkableMinX: WALKABLE_MIN,
      walkableMaxX: WALKABLE_MAX,
      walkableMinY: WALKABLE_MIN,
      walkableMaxY: WALKABLE_MAX,
      blockedTiles: [],
      spawns: island.id === 'dragon_haven' ? [{ speciesId: 'fire-dragon', count: 1 }] : [],
      behaviorModifiers: {
        activityMultiplier: 1.0,
        allowFlying: true,
      },
    };
  }
  return result;
}
