import React from 'react';
import ReactDOM from 'react-dom/client';

/**
 * 主窗口入口。
 * 按需求本应用主要交互都在"宠物悬浮窗 + 快捷面板"完成，不需要独立的主管理窗口常驻，
 * 这里保留一个最简说明页，便于未来扩展（如需要更复杂的历史图表/多宠物统计时再启用）。
 */
function MainAppPlaceholder() {
  return (
    <div
      style={{
        fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
        padding: 24,
        color: '#333',
      }}
    >
      <h2>桌宠饮食健康</h2>
      <p>所有功能已集成到桌面宠物悬浮窗中，点击宠物即可打开快捷记录面板。</p>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <MainAppPlaceholder />
  </React.StrictMode>
);
