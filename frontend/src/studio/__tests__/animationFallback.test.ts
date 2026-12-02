import { describe, expect, it } from 'vitest';
import { getPlaybackFrames, resolveAnimationClip } from '../../runtime/AnimationFallback';
import type { AnimationClip } from '../../runtime/types';

function makeClip(id: string, name: string, sheetIndices: number[], extra?: Partial<AnimationClip>): AnimationClip {
  return {
    id,
    name,
    displayName: name,
    category: 'basic',
    assetId: 'asset_1',
    frames: sheetIndices.map((idx) => ({
      sheetIndex: idx,
      assetId: 'asset_1',
      x: idx * 160,
      y: 0,
      width: 160,
      height: 160,
    })),
    fps: 10,
    loop: true,
    reverse: false,
    playbackSpeed: 1,
    events: [],
    ...extra,
  };
}

describe('M3: Animation Editor - Fallback & Playback Helpers', () => {
  it('resolves exact animation, configured fallback, and default idle/walking fallback', () => {
    const idleClip = makeClip('c_idle', 'idle', [0, 1]);
    const walkClip = makeClip('c_walk', 'walking', [2, 3]);
    const emptySkill = makeClip('c_fire', 'breathing_fire', [], {
      fallbackAnimationId: 'c_walk',
    });

    const species = { animations: [idleClip, walkClip, emptySkill] };

    const exact = resolveAnimationClip(species, 'walking');
    expect(exact.clip?.id).toBe('c_walk');
    expect(exact.usedFallback).toBe(false);
    expect(exact.resolvedReason).toBe('exact');

    const configuredFb = resolveAnimationClip(species, 'breathing_fire');
    expect(configuredFb.clip?.id).toBe('c_walk');
    expect(configuredFb.usedFallback).toBe(true);
    expect(configuredFb.resolvedReason).toBe('configured_fallback');

    const missing = resolveAnimationClip(species, 'sleeping');
    expect(missing.clip?.id).toBe('c_idle');
    expect(missing.usedFallback).toBe(true);
    expect(missing.resolvedReason).toBe('default_idle');
  });

  it('orders playback frames in reverse and applies playbackSpeed and durationMs overrides', () => {
    const clip = makeClip('c_1', 'walking', [10, 11, 12], {
      fps: 10,
      reverse: true,
      playbackSpeed: 2,
    });
    clip.frames[1].durationMs = 400; // index 1 (sheetIndex 11)

    const frames = getPlaybackFrames(clip);
    expect(frames.map((f) => f.frame.sheetIndex)).toEqual([12, 11, 10]);
    expect(frames[0].durationMs).toBe(50); // 1000 / (10 * 2)
    expect(frames[1].durationMs).toBe(200); // 400 / 2
    expect(frames[2].durationMs).toBe(50);
  });
});
