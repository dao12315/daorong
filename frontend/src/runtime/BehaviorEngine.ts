import type {
  BehaviorActionType,
  BehaviorConfig,
  DragonStats,
  PersonalityProfile,
} from './types';

export interface BehaviorEvalContext {
  hasNearbyDragon: boolean;
  playerInteracted?: boolean;
  allowFlying?: boolean;
}

export interface ScoredBehavior {
  action: BehaviorActionType;
  score: number;
  reason: string;
}

export interface BehaviorDecision {
  action: BehaviorActionType;
  preferredStateNames: string[];
  movementMode: 'none' | 'walk' | 'run' | 'fly';
  durationSec: number;
  scores: ScoredBehavior[];
}

export function clampStat(val: number): number {
  return Math.max(0, Math.min(100, val));
}

export function tickDragonStats(
  stats: DragonStats,
  config: BehaviorConfig,
  activeAction: BehaviorActionType,
  dtSec: number
): DragonStats {
  const dtMin = dtSec / 60;
  let hunger = stats.hunger - config.hungerDecayPerMin * dtMin;
  let energy = stats.energy - config.energyDecayPerMin * dtMin;
  let happiness = stats.happiness - config.happinessDecayPerMin * dtMin;

  if (activeAction === 'eat') {
    hunger += 12 * dtSec;
    happiness += 3 * dtSec;
  } else if (activeAction === 'sleep') {
    energy += 10 * dtSec;
  } else if (activeAction === 'play' || activeAction === 'react') {
    happiness += 8 * dtSec;
    energy -= 1.5 * dtSec;
  }

  return {
    hunger: clampStat(hunger),
    energy: clampStat(energy),
    happiness: clampStat(happiness),
  };
}

export function scoreBehaviors(
  config: BehaviorConfig,
  personality: PersonalityProfile,
  stats: DragonStats,
  ctx: BehaviorEvalContext
): ScoredBehavior[] {
  const results: ScoredBehavior[] = [];

  for (const rule of config.rules) {
    if (!rule.enabled) continue;

    // Threshold checks
    if (rule.minHunger !== undefined && stats.hunger < rule.minHunger) continue;
    if (rule.maxHunger !== undefined && stats.hunger > rule.maxHunger) continue;
    if (rule.minEnergy !== undefined && stats.energy < rule.minEnergy) continue;
    if (rule.maxEnergy !== undefined && stats.energy > rule.maxEnergy) continue;
    if (rule.minHappiness !== undefined && stats.happiness < rule.minHappiness) continue;

    let score = rule.weight;
    let reason = `Base(${rule.weight})`;

    switch (rule.action) {
      case 'eat': {
        const urgency = Math.max(0, (50 - stats.hunger) * 1.6);
        score += urgency;
        if (urgency > 0) reason += ` + HungerUrgency(${Math.round(urgency)})`;
        break;
      }
      case 'sleep': {
        const fatigue = Math.max(0, (45 - stats.energy) * 1.5);
        const lazyBonus = personality.laziness * 0.35;
        score += fatigue + lazyBonus;
        reason += ` + Lazy(${Math.round(lazyBonus)})`;
        break;
      }
      case 'idle': {
        const lazyBonus = personality.laziness * 0.45;
        score += lazyBonus;
        reason += ` + Lazy(${Math.round(lazyBonus)})`;
        break;
      }
      case 'wander': {
        const activeBonus = (100 - personality.laziness) * 0.25;
        score += activeBonus;
        break;
      }
      case 'explore': {
        const curBonus = personality.curiosity * 0.55;
        score += curBonus;
        reason += ` + Curiosity(${Math.round(curBonus)})`;
        break;
      }
      case 'play': {
        const playBonus = personality.playfulness * 0.6;
        score += playBonus;
        reason += ` + Playful(${Math.round(playBonus)})`;
        break;
      }
      case 'avoid': {
        if (!ctx.hasNearbyDragon) {
          score = 0;
        } else {
          const shyBonus = personality.shyness * 0.7;
          score += shyBonus;
          reason += ` + Shy(${Math.round(shyBonus)})`;
        }
        break;
      }
      case 'react': {
        score = ctx.playerInteracted ? score + 100 : 0;
        break;
      }
      case 'follow': {
        score += personality.playfulness * 0.3 + (100 - personality.shyness) * 0.2;
        break;
      }
    }

    if (score > 0) {
      results.push({ action: rule.action, score: Math.round(score), reason });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}

const ACTION_TO_STATE_MAP: Record<
  BehaviorActionType,
  { states: string[]; mode: 'none' | 'walk' | 'run' | 'fly'; minDur: number; maxDur: number }
> = {
  wander: { states: ['WALKING', 'WALK', 'FLYING'], mode: 'walk', minDur: 5, maxDur: 9 },
  idle: { states: ['IDLE', 'FULL'], mode: 'none', minDur: 2.5, maxDur: 5 },
  explore: { states: ['FLYING', 'FLY', 'WALKING'], mode: 'fly', minDur: 6, maxDur: 10 },
  eat: { states: ['EATING', 'HUNGRY'], mode: 'none', minDur: 5, maxDur: 8 },
  sleep: { states: ['SLEEPING', 'IDLE'], mode: 'none', minDur: 6, maxDur: 10 },
  play: { states: ['PLAYING', 'HAPPY', 'FLYING'], mode: 'run', minDur: 4, maxDur: 7 },
  follow: { states: ['FOLLOWING', 'WALKING'], mode: 'walk', minDur: 4, maxDur: 7 },
  react: { states: ['REACTING', 'HAPPY'], mode: 'none', minDur: 3, maxDur: 5 },
  avoid: { states: ['SCARED', 'RUNNING', 'WALKING'], mode: 'run', minDur: 3, maxDur: 5 },
};

export function decideNextBehavior(
  config: BehaviorConfig,
  personality: PersonalityProfile,
  stats: DragonStats,
  ctx: BehaviorEvalContext
): BehaviorDecision {
  const scores = scoreBehaviors(config, personality, stats, ctx);
  const topPool = scores.slice(0, 3);

  let chosen: BehaviorActionType = 'wander';
  if (topPool.length > 0) {
    // Weighted pick among top 3 so behavior feels organic while respecting high-priority urgency
    const total = topPool.reduce((s, item) => s + item.score, 0);
    let r = Math.random() * total;
    for (const item of topPool) {
      r -= item.score;
      if (r <= 0) {
        chosen = item.action;
        break;
      }
    }
  }

  const mapping = ACTION_TO_STATE_MAP[chosen];
  let mode = mapping.mode;
  if (mode === 'fly' && ctx.allowFlying === false) {
    mode = 'walk';
  }
  const durationSec =
    mapping.minDur + Math.random() * (mapping.maxDur - mapping.minDur);

  return {
    action: chosen,
    preferredStateNames: mapping.states,
    movementMode: mode,
    durationSec,
    scores,
  };
}
