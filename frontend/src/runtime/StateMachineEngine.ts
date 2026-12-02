import type {
  DragonStateDef,
  DragonStats,
  StateTransitionRule,
} from './types';

export interface StateEvalContext {
  stats: DragonStats;
  isMoving: boolean;
  interactionEvent?: string;
}

export class StateMachineEngine {
  private states: DragonStateDef[];
  private transitions: StateTransitionRule[];
  private currentState: DragonStateDef;
  private elapsedSec = 0;
  private targetDurationSec = 3;

  constructor(
    states: DragonStateDef[],
    transitions: StateTransitionRule[],
    initialStateId?: string
  ) {
    this.states = states;
    this.transitions = transitions;
    const found =
      (initialStateId ? states.find((s) => s.id === initialStateId) : undefined) ??
      states[0];

    if (!found) {
      throw new Error('StateMachineEngine requires at least one state.');
    }

    this.currentState = found;
    this.resetDuration();
  }

  private resetDuration() {
    const min = Math.max(0.2, this.currentState.minDurationSec || 1);
    const max = Math.max(min, this.currentState.maxDurationSec || min);
    this.elapsedSec = 0;
    this.targetDurationSec = min + Math.random() * (max - min);
  }

  public getCurrentState(): DragonStateDef {
    return this.currentState;
  }

  public getElapsedSec(): number {
    return this.elapsedSec;
  }

  public updateConfig(states: DragonStateDef[], transitions: StateTransitionRule[]) {
    this.states = states;
    this.transitions = transitions;
    const refreshed = states.find((s) => s.id === this.currentState.id) ?? states[0];
    if (refreshed) {
      this.currentState = refreshed;
    }
  }

  /**
   * Attempts to transition to targetStateId while respecting interruptible & priority rules
   * to prevent conflicting behaviors from thrashing states.
   */
  public requestState(
    targetStateId: string,
    options?: { force?: boolean; requestPriority?: number }
  ): boolean {
    if (targetStateId === this.currentState.id) return false;
    const target = this.states.find((s) => s.id === targetStateId);
    if (!target) return false;

    const reqPriority = options?.requestPriority ?? target.priority;
    const isLocked =
      !this.currentState.interruptible && this.elapsedSec < this.currentState.minDurationSec;

    if (!options?.force && isLocked && reqPriority <= this.currentState.priority) {
      return false;
    }

    this.currentState = target;
    this.resetDuration();
    return true;
  }

  /**
   * Advances state timer and evaluates outgoing transitions sorted by priority (highest first).
   * Returns true if a transition occurred.
   */
  public tick(dtSec: number, ctx: StateEvalContext): boolean {
    this.elapsedSec += dtSec;

    const candidates = this.transitions
      .filter((t) => t.fromStateId === this.currentState.id)
      .sort((a, b) => b.priority - a.priority);

    for (const rule of candidates) {
      if (this.matchesCondition(rule, ctx)) {
        const changed = this.requestState(rule.toStateId, {
          requestPriority: rule.priority,
        });
        if (changed) return true;
      }
    }

    return false;
  }

  private matchesCondition(rule: StateTransitionRule, ctx: StateEvalContext): boolean {
    switch (rule.conditionType) {
      case 'timer':
        return this.elapsedSec >= this.targetDurationSec;

      case 'movement_start':
        return ctx.isMoving;

      case 'movement_stop':
        return !ctx.isMoving;

      case 'interaction':
        return Boolean(
          ctx.interactionEvent &&
            (!rule.conditionKey || ctx.interactionEvent === rule.conditionKey)
        );

      case 'stat_below': {
        const key = (rule.conditionKey ?? 'hunger') as keyof DragonStats;
        const val = ctx.stats[key];
        const threshold = Number(rule.conditionValue ?? 30);
        return typeof val === 'number' && val < threshold;
      }

      case 'stat_above': {
        const key = (rule.conditionKey ?? 'hunger') as keyof DragonStats;
        const val = ctx.stats[key];
        const threshold = Number(rule.conditionValue ?? 80);
        return typeof val === 'number' && val > threshold;
      }

      case 'manual':
      default:
        return false;
    }
  }
}
