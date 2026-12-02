import type { AssetFormat, AssetRecord, SpriteFrameRef } from '../../runtime/types';

export interface GridCutResult {
  cols: number;
  rows: number;
  totalFrames: number;
  remainderX: number;
  remainderY: number;
  warnings: string[];
}

export function validateImageFile(file: { name: string; type: string; size: number }): {
  valid: boolean;
  error?: string;
} {
  const lower = file.name.toLowerCase();
  const isPng = file.type === 'image/png' || lower.endsWith('.png');
  const isWebp = file.type === 'image/webp' || lower.endsWith('.webp');

  if (!isPng && !isWebp) {
    return {
      valid: false,
      error: `File "${file.name}" không đúng định dạng (chỉ hỗ trợ PNG hoặc WebP).`,
    };
  }
  if (file.size <= 0) {
    return {
      valid: false,
      error: `File "${file.name}" bị rỗng (0 bytes).`,
    };
  }
  return { valid: true };
}

export function computeGridCut(
  imageWidth: number,
  imageHeight: number,
  frameWidth: number,
  frameHeight: number
): GridCutResult {
  const warnings: string[] = [];
  if (imageWidth <= 0 || imageHeight <= 0) {
    return {
      cols: 0,
      rows: 0,
      totalFrames: 0,
      remainderX: 0,
      remainderY: 0,
      warnings: ['Kích thước ảnh không hợp lệ (<= 0).'],
    };
  }

  const safeFw = Math.max(1, Math.floor(frameWidth));
  const safeFh = Math.max(1, Math.floor(frameHeight));

  if (safeFw > imageWidth || safeFh > imageHeight) {
    warnings.push('Kích thước frame lớn hơn kích thước ảnh gốc.');
  }

  const cols = Math.max(1, Math.floor(imageWidth / safeFw));
  const rows = Math.max(1, Math.floor(imageHeight / safeFh));
  const remainderX = imageWidth % safeFw;
  const remainderY = imageHeight % safeFh;

  if (remainderX !== 0 || remainderY !== 0) {
    warnings.push(
      `Ảnh (${imageWidth}×${imageHeight}) không chia hết cho frame (${safeFw}×${safeFh}), dư (${remainderX}px, ${remainderY}px).`
    );
  }

  return {
    cols,
    rows,
    totalFrames: cols * rows,
    remainderX,
    remainderY,
    warnings,
  };
}

export function buildFrameRefsFromIndices(
  asset: Pick<AssetRecord, 'id' | 'cols' | 'frameWidth' | 'frameHeight' | 'totalFrames'>,
  indices: number[]
): SpriteFrameRef[] {
  const cols = Math.max(1, asset.cols);
  const refs: SpriteFrameRef[] = [];
  for (const idx of indices) {
    if (idx < 0 || idx >= asset.totalFrames) continue;
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    refs.push({
      sheetIndex: idx,
      assetId: asset.id,
      x: col * asset.frameWidth,
      y: row * asset.frameHeight,
      width: asset.frameWidth,
      height: asset.frameHeight,
    });
  }
  return refs;
}

function detectAlphaChannel(img: HTMLImageElement): boolean {
  try {
    const canvas = document.createElement('canvas');
    const sampleW = Math.min(img.naturalWidth, 256);
    const sampleH = Math.min(img.naturalHeight, 256);
    canvas.width = sampleW;
    canvas.height = sampleH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return true;
    ctx.drawImage(img, 0, 0, sampleW, sampleH);
    const data = ctx.getImageData(0, 0, sampleW, sampleH).data;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 255) return true;
    }
    return false;
  } catch {
    return true;
  }
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(`Không thể đọc file "${file.name}".`));
    reader.readAsDataURL(file);
  });
}

export function loadImageDimensions(src: string, fileName: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth <= 0 || img.naturalHeight <= 0) {
        reject(new Error(`Ảnh "${fileName}" bị lỗi kích thước (0×0).`));
        return;
      }
      resolve(img);
    };
    img.onerror = () => reject(new Error(`Ảnh "${fileName}" bị lỗi hoặc không thể giải mã.`));
    img.src = src;
  });
}

export async function importImageAssetFile(
  file: File,
  speciesId: string
): Promise<AssetRecord> {
  const validation = validateImageFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const src = await readFileAsDataUrl(file);
  const img = await loadImageDimensions(src, file.name);
  const width = img.naturalWidth;
  const height = img.naturalHeight;
  const hasAlpha = detectAlphaChannel(img);

  // Preserve original pixel dimensions without any resizing
  const isLikelySheet = width >= 256 && width > height;
  const defaultFrameSize = isLikelySheet ? Math.min(160, height) : width;
  const frameWidth = Math.max(1, defaultFrameSize);
  const frameHeight = Math.max(1, isLikelySheet ? Math.min(160, height) : height);
  const cut = computeGridCut(width, height, frameWidth, frameHeight);

  const lower = file.name.toLowerCase();
  const format: AssetFormat = isLikelySheet
    ? 'spritesheet'
    : lower.endsWith('.webp') || file.type === 'image/webp'
      ? 'webp'
      : 'png';

  return {
    id: `asset_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    speciesId,
    name: file.name,
    format,
    src,
    width,
    height,
    frameWidth,
    frameHeight,
    cols: cut.cols,
    rows: cut.rows,
    totalFrames: cut.totalFrames,
    hasAlpha,
    byteSize: file.size,
    createdAt: new Date().toISOString(),
  };
}
