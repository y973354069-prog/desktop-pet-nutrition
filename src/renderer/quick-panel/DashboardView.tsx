import { useState } from 'react';
import type { UserProfile } from '@shared/profile';
import type { DailyThresholds } from '@shared/nutrients';
import type { DailySummary } from '../petApiTypes';
import { buildNutrientDisplayList, getVisibleNutrientIds, groupNutrientIds, STATUS_LABELS, type NutrientDisplayItem } from './nutrientDisplay';

interface DashboardViewProps {
  profile: UserProfile;
  thresholds: DailyThresholds;
  summary: DailySummary;
  onRemoveLog: (id: string) => void;
}

function NutrientRow({ item }: { item: NutrientDisplayItem }) {
  return (
    <div className="nutrient-row">
      <div className="nutrient-icon">{item.icon}</div>
      <div className="nutrient-info">
        <div className="nutrient-name-row">
          <span className="nutrient-name">{item.name}</span>
          <span className="nutrient-value">
            {item.value}
            {item.unit} / {item.target}
            {item.unit}
          </span>
        </div>
        <div className="nutrient-bar-track">
          <div
            className="nutrient-bar-fill"
            style={{
              width: `${Math.min(100, item.percentOfTarget)}%`,
              background:
                item.status === 'high'
                  ? '#ff8080'
                  : item.status === 'low'
                  ? '#ffb703'
                  : item.status === 'ideal'
                  ? '#6fd8ff'
                  : '#6bd94f',
            }}
          />
          {item.percentOfTarget > 100 && (
            <div
              style={{
                position: 'absolute',
                top: 0,
                right: 0,
                height: '100%',
                width: 2,
                background: '#fff',
              }}
            />
          )}
        </div>
      </div>
      <span className={`status-badge status-${item.status}`}>{STATUS_LABELS[item.status]}</span>
    </div>
  );
}

export function DashboardView({ profile, thresholds, summary, onRemoveLog }: DashboardViewProps) {
  const visibleIds = getVisibleNutrientIds(profile);
  const items = buildNutrientDisplayList(summary.totals, thresholds, visibleIds);
  const grouped = groupNutrientIds(visibleIds);
  const itemById = new Map(items.map((item) => [item.id, item]));

  // 基础营养素（六大营养素+水+游离糖）始终展开；维生素/微量元素/其他成分默认折叠，避免列表过长
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({ vitamin: true, mineral: true });

  function toggleGroup(group: string) {
    setCollapsed((prev) => ({ ...prev, [group]: !prev[group] }));
  }

  return (
    <div>
      <div style={{ marginBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <div style={{ fontSize: 13, fontWeight: 600 }}>今日营养摄入</div>
        <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)' }}>{summary.logDate}</div>
      </div>

      {grouped.map(({ group, label, ids }) => {
        const isCollapsible = group === 'vitamin' || group === 'mineral';
        const isCollapsed = isCollapsible && collapsed[group];
        return (
          <div key={group} style={{ marginBottom: 8 }}>
            {group !== 'macro' && (
              <div
                onClick={() => isCollapsible && toggleGroup(group)}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: 11,
                  fontWeight: 600,
                  color: 'rgba(255,255,255,0.55)',
                  margin: '6px 0',
                  cursor: isCollapsible ? 'pointer' : 'default',
                }}
              >
                <span>
                  {label}（{ids.length}）
                </span>
                {isCollapsible && <span>{isCollapsed ? '展开 ▾' : '收起 ▴'}</span>}
              </div>
            )}
            {!isCollapsed &&
              ids.map((id) => {
                const item = itemById.get(id);
                return item ? <NutrientRow key={id} item={item} /> : null;
              })}
          </div>
        );
      })}

      <div style={{ marginTop: 16 }}>
        <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>今日记录（{summary.entries.length}）</div>
        {summary.entries.length === 0 ? (
          <div className="empty-hint">还没有记录，去"记一下"添加今天吃的食物吧</div>
        ) : (
          [...summary.entries].reverse().map((entry) => (
            <div className="log-entry" key={entry.id}>
              <div>
                <div>{entry.foodNameSnapshot}</div>
                <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)' }}>
                  {entry.grams}g · {new Date(entry.loggedAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                  {entry.fromAi ? ' · AI分析' : ''}
                </div>
              </div>
              <button className="icon-btn" onClick={() => onRemoveLog(entry.id)}>
                ✕
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
