/**
 * Pet State Adapter（宠物状态适配层）
 *
 * 设计目的：把"业务事件"（本应用中是饮食/营养摄入达标情况）与
 * "宠物 runtime 能理解的标准状态/动作枚举"（PetAction）解耦。
 *
 * 为什么需要这一层：
 *  - 宠物 runtime（窗口、SpriteAnimator、导入的各种社区素材）只认识一套统一的
 *    PetAction 枚举（idle/walk/happy/sad/sick/eat/...），它不关心、也不应该关心
 *    这些状态具体是由"吃了什么食物"驱动的，还是未来可能扩展的其它事件源
 *    （例如：专注计时完成、任务打卡、代码提交等——只要接入方实现同样的
 *    "事件 -> 标准状态"转换函数，就能复用同一套宠物 runtime）。
 *  - 主进程（持久化 mood/health 到数据库）和渲染进程（宠物窗口本地即时表现）
 *    都需要做"当前 mood/health -> 应该播放什么动作"的判断，过去这段逻辑在两处
 *    各写了一份、容易出现行为不一致，现在统一收敛到这里，单一数据源。
 *
 * 使用方式：
 *  - 业务事件发生后，先计算出 mood/health（见 petMoodService.computeMoodAndHealth），
 *    再调用本文件的 pickPetActionFromMoodHealth 得到标准 PetAction。
 *  - 一次性表演类事件（如"刚记录了一餐"）可以直接调用 pickPetActionForEvent
 *    得到对应的临时动作（如 'eat'），播放完毕后再回落到根据 mood/health 决定的常态动作。
 */
import type { PetAction } from './pet';

/** 本应用当前支持的"业务事件"类型，未来可按需扩展（如打卡、专注完成等） */
export type PetLifecycleEvent =
  | { type: 'meal-logged' } // 记录了一餐
  | { type: 'daily-fully-on-track' } // 当日所有已启用成分均达标
  | { type: 'idle-tick' }; // 常规心跳，无特殊事件，回落到按 mood/health 判断

/**
 * 一次性表演类动作：事件发生的瞬间应该播放什么动作。
 * 返回 null 表示该事件不触发表演动作，应使用 pickPetActionFromMoodHealth 的结果。
 */
export function pickPetActionForEvent(event: PetLifecycleEvent): PetAction | null {
  switch (event.type) {
    case 'meal-logged':
      return 'eat';
    case 'daily-fully-on-track':
      return 'happy';
    default:
      return null;
  }
}

/**
 * 常态动作：根据当前 mood（心情，0-100）与 health（健康，0-100）
 * 判定宠物应该处于的标准状态。这是主进程与渲染进程共用的唯一权威实现。
 */
export function pickPetActionFromMoodHealth(mood: number, health: number): PetAction {
  if (health < 30) return 'sick';
  if (mood < 40) return 'sad';
  if (mood >= 75 && health >= 70) return 'happy';
  return 'idle';
}
