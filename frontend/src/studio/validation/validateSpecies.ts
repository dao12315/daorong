import type { AssetRecord, DragonSpecies } from '../../runtime/types';

export interface ValidationIssue {
  severity: 'error' | 'warning';
  speciesId: string;
  speciesName: string;
  message: string;
}

export function validateSpeciesForExport(
  species: DragonSpecies,
  assets: AssetRecord[]
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const assetMap = new Map(assets.map((a) => [a.id, a]));

  if (!species.id.trim() || !species.name.trim()) {
    issues.push({
      severity: 'error',
      speciesId: species.id,
      speciesName: species.name,
      message: 'Thiếu ID hoặc tên loài rồng.',
    });
  }

  if (species.spriteSheetAssetId && !assetMap.has(species.spriteSheetAssetId)) {
    issues.push({
      severity: 'error',
      speciesId: species.id,
      speciesName: species.name,
      message: `Sprite Sheet chính "${species.spriteSheetAssetId}" không tồn tại trong Asset Manager.`,
    });
  }

  if (species.animations.length === 0) {
    issues.push({
      severity: 'error',
      speciesId: species.id,
      speciesName: species.name,
      message: 'Loài rồng chưa có animation nào.',
    });
  }

  const animIds = new Set(species.animations.map((a) => a.id));

  for (const anim of species.animations) {
    if (anim.frames.length === 0) {
      issues.push({
        severity: 'error',
        speciesId: species.id,
        speciesName: species.name,
        message: `Animation "${anim.displayName}" chưa có frame nào.`,
      });
    }
    if (anim.assetId && !assetMap.has(anim.assetId)) {
      issues.push({
        severity: 'error',
        speciesId: species.id,
        speciesName: species.name,
        message: `Animation "${anim.displayName}" tham chiếu asset "${anim.assetId}" không tồn tại.`,
      });
    }
    for (const f of anim.frames) {
      const refAsset = assetMap.get(f.assetId);
      if (!refAsset) {
        issues.push({
          severity: 'error',
          speciesId: species.id,
          speciesName: species.name,
          message: `Frame #${f.sheetIndex} trong "${anim.displayName}" tham chiếu asset bị thiếu.`,
        });
        break;
      }
      if (f.sheetIndex < 0 || f.sheetIndex >= refAsset.totalFrames) {
        issues.push({
          severity: 'warning',
          speciesId: species.id,
          speciesName: species.name,
          message: `Frame #${f.sheetIndex} trong "${anim.displayName}" vượt quá số frame của asset (${refAsset.totalFrames}).`,
        });
        break;
      }
    }
  }

  if (species.states.length === 0) {
    issues.push({
      severity: 'error',
      speciesId: species.id,
      speciesName: species.name,
      message: 'Chưa cấu hình trạng thái (State) nào.',
    });
  }

  for (const st of species.states) {
    if (!st.animationId) {
      issues.push({
        severity: 'warning',
        speciesId: species.id,
        speciesName: species.name,
        message: `State "${st.name}" chưa gắn animation (sẽ dùng fallback).`,
      });
    } else if (!animIds.has(st.animationId)) {
      issues.push({
        severity: 'error',
        speciesId: species.id,
        speciesName: species.name,
        message: `State "${st.name}" tham chiếu animation "${st.animationId}" không tồn tại.`,
      });
    }
  }

  if (species.movement.walkSpeed <= 0) {
    issues.push({
      severity: 'error',
      speciesId: species.id,
      speciesName: species.name,
      message: 'Tốc độ đi bộ (walkSpeed) phải lớn hơn 0.',
    });
  }

  return issues;
}
