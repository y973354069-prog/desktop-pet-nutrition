/**
 * 渲染进程侧的宠物动作选择。
 * 实际判断逻辑统一收敛在 shared/petStateAdapter（adapter 层），
 * 保证主进程持久化计算与宠物窗口本地即时表现使用同一套规则，不会出现行为不一致。
 */
export { pickPetActionFromMoodHealth as pickPetActionFromState } from '@shared/petStateAdapter';
