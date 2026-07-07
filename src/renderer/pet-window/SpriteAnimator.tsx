import { useEffect, useRef, useState } from 'react';
import type { PetAction, PetAnimationClip, PetManifest } from '@shared/pet';
import { getGridOverride } from './spriteGridOverrides';

interface SpriteAnimatorProps {
  petId: string;
  manifest: PetManifest;
  spritesheetUrl: string;
  action: PetAction;
  /** 渲染的显示尺寸（正方形边长，像素），单帧会被等比缩放后在该尺寸内居中展示 */
  displaySize: number;
}

interface ResolvedFrameGrid {
  usedAction: PetAction;
  frameWidth: number;
  frameHeight: number;
  frameCount: number;
  row: number;
  startCol: number;
  frameDurationMs: number;
  loop: boolean;
  /** 显式逐帧坐标（若素材提供），优先于 row/startCol 网格推断 */
  frames?: Array<{ x: number; y: number }>;
}

function resolveClip(manifest: PetManifest, action: PetAction): { clip: PetAnimationClip; usedAction: PetAction } | null {
  const clip = manifest.animations[action];
  if (clip) return { clip, usedAction: action };
  // 回退顺序：找不到目标动作时，尽量退到 idle，再退到任意第一个可用动作
  const idle = manifest.animations.idle;
  if (idle) return { clip: idle, usedAction: 'idle' };
  const firstKey = Object.keys(manifest.animations)[0] as PetAction | undefined;
  if (firstKey) return { clip: manifest.animations[firstKey]!, usedAction: firstKey };
  return null;
}

/**
 * 解析出最终渲染用的帧网格参数：
 * 优先使用 spriteGridOverrides 里针对该宠物 id + 动作的"人工校正网格"
 * （用于修正个别社区素材 pet.json 里标注错误的 frameWidth/frameCount），
 * 若没有对应覆盖配置，则完全信任 pet.json 原始描述。
 */
function resolveFrameGrid(petId: string, manifest: PetManifest, action: PetAction): ResolvedFrameGrid | null {
  const resolved = resolveClip(manifest, action);
  if (!resolved) return null;
  const { clip, usedAction } = resolved;

  const override = getGridOverride(petId, usedAction);
  if (override) {
    return {
      usedAction,
      frameWidth: override.frameWidth,
      frameHeight: override.frameHeight,
      frameCount: override.frameCount,
      row: override.row,
      startCol: override.startCol ?? 0,
      frameDurationMs: clip.frameDurationMs,
      loop: clip.loop,
    };
  }

  return {
    usedAction,
    frameWidth: clip.frameWidth,
    frameHeight: clip.frameHeight,
    frameCount: clip.frameCount,
    row: clip.row ?? 0,
    startCol: clip.startCol ?? 0,
    frameDurationMs: clip.frameDurationMs,
    loop: clip.loop,
    frames: clip.frames,
  };
}

/**
 * 通用雪碧图动画播放器。
 *
 * 实现方式：Canvas 2D 逐帧绘制。每次切换帧时先 clearRect 清空画布，
 * 再用 drawImage 把雪碧图上的目标矩形区域精确绘制到画布上——drawImage 的裁切
 * 参数是像素级精确的，不存在背景图缩放、子像素定位、CSS 层合成等任何可能
 * 导致"露出相邻帧"的中间环节。
 *
 * 裁切坐标来源：优先使用 spriteGridOverrides.ts 中针对该宠物的人工校正网格
 * （用于修正个别社区素材 pet.json 标注有误的场景），否则使用 pet.json 原始配置。
 */
export function SpriteAnimator({ petId, manifest, spritesheetUrl, action, displaySize }: SpriteAnimatorProps) {
  const grid = resolveFrameGrid(petId, manifest, action);
  const [frameIndex, setFrameIndex] = useState(0);
  const timerRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const [imageReady, setImageReady] = useState(false);

  // 加载雪碧图整图（只加载一次，切帧时复用同一个 Image 对象）
  useEffect(() => {
    setImageReady(false);
    const img = new Image();
    img.onload = () => {
      imageRef.current = img;
      setImageReady(true);
    };
    img.src = spritesheetUrl;
    return () => {
      imageRef.current = null;
    };
  }, [spritesheetUrl]);

  useEffect(() => {
    setFrameIndex(0);
  }, [action]);

  useEffect(() => {
    if (!grid) return;
    if (grid.frameCount <= 1) return;

    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      setFrameIndex((prev) => {
        const next = prev + 1;
        if (next >= grid.frameCount) {
          return grid.loop ? 0 : prev;
        }
        return next;
      });
    }, grid.frameDurationMs);

    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [grid?.usedAction, grid?.frameCount, grid?.frameDurationMs, grid?.loop]);

  const isStatic = !grid || manifest.staticOnly;

  // 用 devicePixelRatio 保证高分屏下画布也是清晰的整数像素网格
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;

  useEffect(() => {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    if (!canvas || !img || !imageReady) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = Math.round(displaySize * dpr);
    canvas.height = Math.round(displaySize * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, displaySize, displaySize);

    if (isStatic || !grid) {
      const scale = Math.min(displaySize / img.naturalWidth, displaySize / img.naturalHeight);
      const w = img.naturalWidth * scale;
      const h = img.naturalHeight * scale;
      ctx.drawImage(img, (displaySize - w) / 2, (displaySize - h) / 2, w, h);
      return;
    }

    let frameX: number;
    let frameY: number;
    if (grid.frames && grid.frames[frameIndex]) {
      frameX = grid.frames[frameIndex].x;
      frameY = grid.frames[frameIndex].y;
    } else {
      frameX = (grid.startCol + frameIndex) * grid.frameWidth;
      frameY = grid.row * grid.frameHeight;
    }

    const scale = Math.min(displaySize / grid.frameWidth, displaySize / grid.frameHeight);
    const destWidth = grid.frameWidth * scale;
    const destHeight = grid.frameHeight * scale;
    const destX = (displaySize - destWidth) / 2;
    const destY = (displaySize - destHeight) / 2;

    // drawImage(image, sx, sy, sWidth, sHeight, dx, dy, dWidth, dHeight)
    // 源矩形是像素级精确裁切，不会带出相邻帧内容。
    ctx.drawImage(img, frameX, frameY, grid.frameWidth, grid.frameHeight, destX, destY, destWidth, destHeight);
  }, [imageReady, grid, frameIndex, displaySize, dpr, isStatic]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: displaySize,
        height: displaySize,
        display: 'block',
      }}
    />
  );
}
