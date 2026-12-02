import { describe, expect, it } from 'vitest';
import { decideNextBehavior, scoreBehaviors, tickDragonStats } from '../../runtime/BehaviorEngine';
import { DEFAULT_BEHAVIOR_CONFIG } from '../storage/seedData';

describe('M6: Utility AI Behavior Engine', () => {
  it('prioritizes eating when hunger is critically low', () => {
    const scores = scoreBehaviors(
      DEFAULT_BEHAVIOR_CONFIG,
      DEFAULT_BEHAVIOR_CONFIG.defaultPersonality,
      { hunger: 15, energy: 80, happiness: 70 },
      { hasNearbyDragon: false }
    );
    expect(scores[0].action).toBe('eat');
  });

  it('prioritizes sleeping when energy is critically low', () => {
    const scores = scoreBehaviors(
      DEFAULT_BEHAVIOR_CONFIG,
      { ...DEFAULT_BEHAVIOR_CONFIG.defaultPersonality, laziness: 80 },
      { hunger: 80, energy: 12, happiness: 70 },
      { hasNearbyDragon: false }
    );
    expect(scores[0].action).toBe('sleep');
  });

  it('updates stats safely within 0..100 and respects allowFlying=false', () => {
    const nextStats = tickDragonStats(
      { hunger: 98, energy: 50, happiness: 50 },
      DEFAULT_BEHAVIOR_CONFIG,
      'eat',
      2
    );
    expect(nextStats.hunger).toBe(100);

    const decision = decideNextBehavior(
      DEFAULT_BEHAVIOR_CONFIG,
      DEFAULT_BEHAVIOR_CONFIG.defaultPersonality,
      { hunger: 80, energy: 80, happiness: 80 },
      { hasNearbyDragon: false, allowFlying: false }
    );
    expect(decision.movementMode).not.toBe('fly');
  });
});
