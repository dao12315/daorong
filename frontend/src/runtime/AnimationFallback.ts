import type {
  AnimationCategory,
  AnimationClip,
  DragonSpecies,
  SpriteFrameRef,
  StandardAnimationKey,
} from './types';

export interface StandardAnimationPreset {
  key: StandardAnimationKey;
  displayName: string;
  category: AnimationCategory;
}

export const STANDARD_ANIMATIONS: StandardAnimationPreset[] = [
  // Cơ bản
  { key: 'idle', displayName: 'Idle', category: 'basic' },
  { key: 'walking', displayName: 'Walking', category: 'basic' },
  { key: 'running', displayName: 'Running', category: 'basic' },
  { key: 'turning', displayName: 'Turning', category: 'basic' },
  // Di chuyển
  { key: 'flying', displayName: 'Flying', category: 'locomotion' },
  { key: 'flying_fast', displayName: 'Flying Fast', category: 'locomotion' },
  { key: 'takeoff', displayName: 'Takeoff', category: 'locomotion' },
  { key: 'landing', displayName: 'Landing', category: 'locomotion' },
  // Sinh hoạt
  { key: 'eating', displayName: 'Eating', category: 'living' },
  { key: 'drinking', displayName: 'Drinking', category: 'living' },
  { key: 'sleeping', displayName: 'Sleeping', category: 'living' },
  { key: 'waking_up', displayName: 'Waking Up', category: 'living' },
  // Cảm xúc
  { key: 'happy', displayName: 'Happy', category: 'emotion' },
  { key: 'sad', displayName: 'Sad', category: 'emotion' },
  { key: 'angry', displayName: 'Angry', category: 'emotion' },
  { key: 'curious', displayName: 'Curious', category: 'emotion' },
  { key: 'scared', displayName: 'Scared', category: 'emotion' },
  // Tương tác
  { key: 'petting', displayName: 'Petting', category: 'interaction' },
  { key: 'following', displayName: 'Following', category: 'interaction' },
  { key: 'playing', displayName: 'Playing', category: 'interaction' },
  { key: 'reacting', displayName: 'Reacting', category: 'interaction' },
  // Kỹ năng
  { key: 'attacking', displayName: 'Attacking', category: 'skill' },
  { key: 'breathing_fire', displayName: 'Breathing Fire', category: 'skill' },
  { key: 'casting_magic', displayName: 'Casting Magic', category: 'skill' },
];

export interface ResolvedAnimation {
  clip: AnimationClip | null;
  usedFallback: boolean;
  resolvedReason: 'exact' | 'configured_fallback' | 'default_idle' | 'first_available' | 'none';
}

/**
 * Resolves an animation clip by name or id with safe fallback chain:
 * 1. Exact match (by id or name) with >= 1 frame
 * 2. Configured fallbackAnimationId
 * 3. 'idle' or 'walking' default clip
 * 4. First available clip with frames
 */
export function resolveAnimationClip(
  species: Pick<DragonSpecies, 'animations'>,
  requestedNameOrId: string
): ResolvedAnimation {
  const clips = species.animations;
  if (clips.length === 0) {
    return { clip: null, usedFallback: false, resolvedReason: 'none' };
  }

  const normalized = requestedNameOrId.trim().toLowerCase();
  const exact = clips.find(
    (c) => c.id === requestedNameOrId || c.name.toLowerCase() === normalized
  );

  if (exact && exact.frames.length > 0) {
    return { clip: exact, usedFallback: false, resolvedReason: 'exact' };
  }

  if (exact?.fallbackAnimationId) {
    const fb = clips.find((c) => c.id === exact.fallbackAnimationId && c.frames.length > 0);
    if (fb) {
      return { clip: fb, usedFallback: true, resolvedReason: 'configured_fallback' };
    }
  }

  const defaultIdle = clips.find(
    (c) => (c.name === 'idle' || c.name === 'walking') && c.frames.length > 0
  );
  if (defaultIdle) {
    return { clip: defaultIdle, usedFallback: true, resolvedReason: 'default_idle' };
  }

  const firstValid = clips.find((c) => c.frames.length > 0) ?? clips[0] ?? null;
  return {
    clip: firstValid,
    usedFallback: Boolean(firstValid),
    resolvedReason: firstValid ? 'first_available' : 'none',
  };
}

export interface PlaybackFrame {
  orderIndex: number;
  frame: SpriteFrameRef;
  durationMs: number;
}

export function getPlaybackFrames(clip: AnimationClip): PlaybackFrame[] {
  const ordered = clip.reverse ? [...clip.frames].reverse() : clip.frames;
  const speed = Math.max(0.1, clip.playbackSpeed || 1);
  const fps = Math.max(1, clip.fps || 12);
  const baseMs = 1000 / (fps * speed);

  return ordered.map((frame, orderIndex) => ({
    orderIndex,
    frame,
    durationMs: frame.durationMs ? Math.max(10, frame.durationMs / speed) : baseMs,
  }));
}
