import type { PetAction } from '@shared/pet';

/**
 * 特定宠物素材的雪碧图网格"修正配置"。
 *
 * 背景：部分社区雪碧图素材自带的 pet.json 里手工标注的 frameWidth 与图片真实
 * 像素网格不一致（例如把"每帧显示占位宽度"误当成了"网格宽度"），如果直接信任
 * 这些数值做 drawImage 裁切，会裁出"半帧 + 相邻帧一部分"，导致动画播放时出现
 * 诡异的"滑动/重影"。
 *
 * 我们不修改素材文件夹本身（pets/<id>/pet.json、spritesheet.*），而是在代码里
 * 维护一份按宠物 id 精确到每个动作的"真实网格覆盖参数"，SpriteAnimator 渲染时
 * 优先使用这份覆盖表；没有覆盖配置的宠物则按 pet.json 原始描述渲染。
 *
 * 下面 nika 的数值来自对 spritesheet.webp 的像素级分析（透明通道间隙检测），
 * 确认该雪碧图的真实帧网格是"每帧 192px 宽 × 208px 高"，而不是 pet.json 里
 * 标注的 256px 宽；同时各行的真实帧数也与标注不同（有的行实际有 8 帧，而不是
 * 标注的 6 帧）。
 */
export interface GridOverrideClip {
  frameWidth: number;
  frameHeight: number;
  frameCount: number;
  row: number;
  startCol?: number;
}

export const SPRITE_GRID_OVERRIDES: Record<string, Partial<Record<PetAction, GridOverrideClip>>> = {
  nika: {
    idle: { row: 0, frameWidth: 192, frameHeight: 208, frameCount: 6 },
    walk: { row: 1, frameWidth: 192, frameHeight: 208, frameCount: 8 },
    run: { row: 2, frameWidth: 192, frameHeight: 208, frameCount: 8 },
    wave: { row: 3, frameWidth: 192, frameHeight: 208, frameCount: 4 },
    special: { row: 4, frameWidth: 192, frameHeight: 208, frameCount: 5 },
    sick: { row: 5, frameWidth: 192, frameHeight: 208, frameCount: 8 },
    eat: { row: 6, frameWidth: 192, frameHeight: 208, frameCount: 6 },
    happy: { row: 7, frameWidth: 192, frameHeight: 208, frameCount: 6 },
    sad: { row: 8, frameWidth: 192, frameHeight: 208, frameCount: 6 },
  },
};

export function getGridOverride(petId: string, action: PetAction): GridOverrideClip | undefined {
  return SPRITE_GRID_OVERRIDES[petId]?.[action];
}
