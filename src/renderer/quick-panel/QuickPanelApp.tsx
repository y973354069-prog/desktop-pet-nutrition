import { useState } from 'react';
import { useNutritionData } from './useNutritionData';
import { OnboardingView } from './OnboardingView';
import { DashboardView } from './DashboardView';
import { LogFoodView } from './LogFoodView';
import { PetManageView } from './PetManageView';
import { SettingsView } from './SettingsView';
import './styles.css';

type Tab = 'dashboard' | 'log' | 'pet' | 'settings';

export function QuickPanelApp() {
  const { profile, thresholds, summary, loading, reload } = useNutritionData();
  const [tab, setTab] = useState<Tab>('dashboard');

  async function handleRemoveLog(id: string) {
    await window.petApi.removeLog(id);
    await reload();
  }

  async function handleClose() {
    await window.petApi.closeQuickPanel();
  }

  if (loading) {
    return (
      <div className="panel">
        <div className="empty-hint" style={{ margin: 'auto' }}>
          加载中…
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="panel">
        <div className="panel-header">
          <div className="panel-title">🐾 初次见面</div>
          <button className="icon-btn" onClick={handleClose}>
            ✕
          </button>
        </div>
        <div className="panel-body">
          <OnboardingView onCompleted={reload} />
        </div>
      </div>
    );
  }

  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-title">🐾 桌宠饮食健康</div>
        <button className="icon-btn" onClick={handleClose}>
          ✕
        </button>
      </div>

      <div className="panel-tabs">
        <button className={`tab-btn ${tab === 'dashboard' ? 'active' : ''}`} onClick={() => setTab('dashboard')}>
          今日概览
        </button>
        <button className={`tab-btn ${tab === 'log' ? 'active' : ''}`} onClick={() => setTab('log')}>
          记一下
        </button>
        <button className={`tab-btn ${tab === 'pet' ? 'active' : ''}`} onClick={() => setTab('pet')}>
          我的宠物
        </button>
        <button className={`tab-btn ${tab === 'settings' ? 'active' : ''}`} onClick={() => setTab('settings')}>
          设置
        </button>
      </div>

      <div className="panel-body">
        {tab === 'dashboard' && thresholds && summary && (
          <DashboardView profile={profile} thresholds={thresholds} summary={summary} onRemoveLog={handleRemoveLog} />
        )}
        {tab === 'log' && <LogFoodView onLogged={() => { reload(); setTab('dashboard'); }} />}
        {tab === 'pet' && <PetManageView />}
        {tab === 'settings' && <SettingsView profile={profile} onSaved={reload} />}
      </div>
    </div>
  );
}
