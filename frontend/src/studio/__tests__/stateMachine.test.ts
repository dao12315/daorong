import { describe, expect, it } from 'vitest';
import { StateMachineEngine } from '../../runtime/StateMachineEngine';
import type { DragonStateDef, StateTransitionRule } from '../../runtime/types';

const STATES: DragonStateDef[] = [
  {
    id: 'idle',
    name: 'IDLE',
    animationId: 'anim_idle',
    priority: 1,
    interruptible: true,
    loop: true,
    minDurationSec: 1,
    maxDurationSec: 1,
    color: '#38bdf8',
  },
  {
    id: 'walk',
    name: 'WALKING',
    animationId: 'anim_walk',
    priority: 2,
    interruptible: true,
    loop: true,
    minDurationSec: 2,
    maxDurationSec: 2,
    color: '#22c55e',
  },
  {
    id: 'sleep',
    name: 'SLEEPING',
    animationId: 'anim_sleep',
    priority: 5,
    interruptible: false,
    loop: true,
    minDurationSec: 3,
    maxDurationSec: 4,
    color: '#a855f7',
  },
  {
    id: 'react',
    name: 'REACT',
    animationId: 'anim_happy',
    priority: 8,
    interruptible: false,
    loop: false,
    minDurationSec: 1,
    maxDurationSec: 1,
    color: '#ec4899',
  },
];

const TRANSITIONS: StateTransitionRule[] = [
  {
    id: 't1',
    fromStateId: 'idle',
    toStateId: 'walk',
    conditionType: 'timer',
    priority: 1,
  },
  {
    id: 't2',
    fromStateId: 'idle',
    toStateId: 'sleep',
    conditionType: 'stat_below',
    conditionKey: 'energy',
    conditionValue: 25,
    priority: 5,
  },
];

describe('M4: State Machine Engine', () => {
  it('picks higher-priority transition when multiple conditions match', () => {
    const sm = new StateMachineEngine(STATES, TRANSITIONS, 'idle');
    const changed = sm.tick(1.2, {
      stats: { hunger: 80, energy: 15, happiness: 80 },
      isMoving: false,
    });
    expect(changed).toBe(true);
    expect(sm.getCurrentState().id).toBe('sleep');
  });

  it('prevents lower-priority interruption when current state is non-interruptible', () => {
    const sm = new StateMachineEngine(STATES, TRANSITIONS, 'sleep');
    // walk has priority 2 <= sleep priority 5, and sleep minDurationSec is 3s
    const blocked = sm.requestState('walk');
    expect(blocked).toBe(false);
    expect(sm.getCurrentState().id).toBe('sleep');

    // react has priority 8 > sleep priority 5, so it can interrupt
    const allowed = sm.requestState('react');
    expect(allowed).toBe(true);
    expect(sm.getCurrentState().id).toBe('react');
  });
});
