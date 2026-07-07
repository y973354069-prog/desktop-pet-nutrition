import { useEffect, useState } from 'react';
import type { FoodItem, MealType, ExternalFoodSearchItem } from '@shared/food';
import { MEAL_TYPE_LABELS, EXTERNAL_FOOD_SOURCE_LABELS } from '@shared/food';
import { FOOD_CATEGORY_LABELS } from '@shared/food';
import { NUTRIENT_DEFINITIONS, NUTRIENT_ORDER } from '@shared/nutrients';

interface LogFoodViewProps {
  onLogged: () => void;
}

type Mode = 'search' | 'online' | 'ai';

export function LogFoodView({ onLogged }: LogFoodViewProps) {
  const [mode, setMode] = useState<Mode>('search');
  const [mealType, setMealType] = useState<MealType>(guessMealTypeByHour());
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<FoodItem[]>([]);
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [grams, setGrams] = useState('100');
  const [saving, setSaving] = useState(false);

  const [aiText, setAiText] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResults, setAiResults] = useState<
    Array<{ name: string; estimatedGrams: number; nutrients: Record<string, number | undefined> }>
  >([]);

  // ---------- 在线开放数据源搜索（USDA FoodData Central + Open Food Facts） ----------
  const [onlineQuery, setOnlineQuery] = useState('');
  const [onlineLoading, setOnlineLoading] = useState(false);
  const [onlineResults, setOnlineResults] = useState<ExternalFoodSearchItem[]>([]);
  const [onlineErrors, setOnlineErrors] = useState<Partial<Record<string, string>>>({});
  const [selectedOnlineItem, setSelectedOnlineItem] = useState<ExternalFoodSearchItem | null>(null);
  const [importedFood, setImportedFood] = useState<FoodItem | null>(null);
  const [onlineGrams, setOnlineGrams] = useState('100');
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (mode !== 'search') return;
    const handle = window.setTimeout(async () => {
      const res = await window.petApi.searchFoods(query);
      setResults(res);
    }, 150);
    return () => window.clearTimeout(handle);
  }, [query, mode]);

  async function handleSelectFood(food: FoodItem) {
    setSelectedFood(food);
    setGrams(String(food.commonServingGrams ?? 100));
  }

  async function handleConfirmSearchLog() {
    if (!selectedFood) return;
    setSaving(true);
    try {
      await window.petApi.addLog({
        foodId: selectedFood.id,
        foodName: selectedFood.name,
        mealType,
        grams: parseFloat(grams) || 0,
      });
      setSelectedFood(null);
      setQuery('');
      setGrams('100');
      onLogged();
    } finally {
      setSaving(false);
    }
  }

  async function handleAiAnalyze() {
    if (!aiText.trim()) return;
    setAiLoading(true);
    try {
      const res = await window.petApi.aiAnalyzeFood(aiText);
      setAiResults(res.items);
    } finally {
      setAiLoading(false);
    }
  }

  async function handleConfirmAiLog() {
    setSaving(true);
    try {
      for (const item of aiResults) {
        await window.petApi.addLog({
          foodName: item.name,
          mealType,
          grams: item.estimatedGrams,
          nutrientsOverride: item.nutrients,
          fromAi: true,
        });
      }
      setAiText('');
      setAiResults([]);
      onLogged();
    } finally {
      setSaving(false);
    }
  }

  async function handleOnlineSearch() {
    if (!onlineQuery.trim()) return;
    setOnlineLoading(true);
    setOnlineErrors({});
    try {
      const res = await window.petApi.searchFoodsOnline({ query: onlineQuery });
      setOnlineResults(res.items);
      setOnlineErrors(res.errors ?? {});
    } finally {
      setOnlineLoading(false);
    }
  }

  async function handleSelectOnlineItem(item: ExternalFoodSearchItem) {
    setSelectedOnlineItem(item);
    setImportedFood(null);
    setImporting(true);
    try {
      const food = await window.petApi.importFoodOnline({
        externalId: item.externalId,
        source: item.source,
        per100: item.per100,
        name: item.name,
      });
      setImportedFood(food);
      setOnlineGrams(String(food.commonServingGrams ?? 100));
    } finally {
      setImporting(false);
    }
  }

  async function handleConfirmOnlineLog() {
    if (!importedFood) return;
    setSaving(true);
    try {
      await window.petApi.addLog({
        foodId: importedFood.id,
        foodName: importedFood.name,
        mealType,
        grams: parseFloat(onlineGrams) || 0,
      });
      setSelectedOnlineItem(null);
      setImportedFood(null);
      setOnlineQuery('');
      setOnlineResults([]);
      setOnlineGrams('100');
      onLogged();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="meal-type-row">
        {(Object.keys(MEAL_TYPE_LABELS) as MealType[]).map((mt) => (
          <div
            key={mt}
            className={`meal-type-chip ${mealType === mt ? 'selected' : ''}`}
            onClick={() => setMealType(mt)}
          >
            {MEAL_TYPE_LABELS[mt]}
          </div>
        ))}
      </div>

      <div className="panel-tabs" style={{ padding: 0, marginBottom: 10, borderBottom: 'none' }}>
        <button className={`tab-btn ${mode === 'search' ? 'active' : ''}`} onClick={() => setMode('search')}>
          本地库
        </button>
        <button className={`tab-btn ${mode === 'online' ? 'active' : ''}`} onClick={() => setMode('online')}>
          在线搜索
        </button>
        <button className={`tab-btn ${mode === 'ai' ? 'active' : ''}`} onClick={() => setMode('ai')}>
          文字描述（AI）
        </button>
      </div>

      {mode === 'search' && (
        <div>
          <input
            className="form-input"
            placeholder="搜索食物，如：米饭、鸡胸肉…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ marginBottom: 8 }}
          />

          {!selectedFood && (
            <div>
              {results.length === 0 && query.trim() !== '' && (
                <div className="empty-hint">
                  本地库没有找到相关食物，可以试试"在线搜索"接入 USDA / Open Food Facts 公开数据库
                </div>
              )}
              {results.map((food) => (
                <div key={food.id} className="food-search-result" onClick={() => handleSelectFood(food)}>
                  <span>{food.name}</span>
                  <span style={{ color: 'rgba(255,255,255,0.4)' }}>{FOOD_CATEGORY_LABELS[food.category]}</span>
                </div>
              ))}
            </div>
          )}

          {selectedFood && (
            <div>
              <div
                style={{
                  padding: 10,
                  borderRadius: 8,
                  background: 'rgba(255,255,255,0.06)',
                  marginBottom: 10,
                }}
              >
                <div style={{ fontWeight: 600, marginBottom: 4 }}>{selectedFood.name}</div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', marginBottom: 8 }}>
                  {selectedFood.commonServingLabel ?? '每100g参考值'}
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">摄入量（克/毫升）</label>
                  <input
                    className="form-input"
                    type="number"
                    value={grams}
                    onChange={(e) => setGrams(e.target.value)}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-secondary" onClick={() => setSelectedFood(null)}>
                  重新选择
                </button>
                <button
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  disabled={saving}
                  onClick={handleConfirmSearchLog}
                >
                  {saving ? '记录中…' : '确认记录'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {mode === 'online' && (
        <div>
          <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
            <input
              className="form-input"
              placeholder="搜索 USDA / Open Food Facts，如：avocado、卫龙"
              value={onlineQuery}
              onChange={(e) => setOnlineQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleOnlineSearch()}
              style={{ flex: 1 }}
            />
            <button className="btn btn-primary" disabled={onlineLoading || !onlineQuery.trim()} onClick={handleOnlineSearch}>
              {onlineLoading ? '搜索中…' : '搜索'}
            </button>
          </div>

          {Object.entries(onlineErrors).map(([source, msg]) =>
            msg ? (
              <div key={source} className="empty-hint" style={{ color: '#ffb703' }}>
                {EXTERNAL_FOOD_SOURCE_LABELS[source as keyof typeof EXTERNAL_FOOD_SOURCE_LABELS] ?? source}：{msg}
              </div>
            ) : null
          )}

          {!selectedOnlineItem && (
            <div>
              {onlineResults.length === 0 && !onlineLoading && onlineQuery.trim() !== '' && (
                <div className="empty-hint">没有搜到相关食物，换个关键词试试（建议用英文搜索 USDA 基础食材）</div>
              )}
              {onlineResults.map((item) => (
                <div
                  key={`${item.source}-${item.externalId}`}
                  className="food-search-result"
                  onClick={() => handleSelectOnlineItem(item)}
                >
                  <span>
                    {item.name}
                    {item.brand ? <span style={{ color: 'rgba(255,255,255,0.4)' }}> · {item.brand}</span> : null}
                  </span>
                  <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: 10 }}>
                    {EXTERNAL_FOOD_SOURCE_LABELS[item.source]}
                  </span>
                </div>
              ))}
            </div>
          )}

          {selectedOnlineItem && (
            <div>
              <div
                style={{
                  padding: 10,
                  borderRadius: 8,
                  background: 'rgba(255,255,255,0.06)',
                  marginBottom: 10,
                }}
              >
                <div style={{ fontWeight: 600, marginBottom: 4 }}>{selectedOnlineItem.name}</div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', marginBottom: 8 }}>
                  来自 {EXTERNAL_FOOD_SOURCE_LABELS[selectedOnlineItem.source]} · 每100g/100ml参考值
                  {importing ? '（正在导入完整营养数据…）' : ''}
                </div>
                {importedFood && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, color: 'rgba(255,255,255,0.55)', fontSize: 11, marginBottom: 8 }}>
                    {NUTRIENT_ORDER.filter((id) => importedFood.per100[id] !== undefined)
                      .slice(0, 8)
                      .map((id) => (
                        <span key={id}>
                          {NUTRIENT_DEFINITIONS[id].icon} {importedFood.per100[id]}
                          {NUTRIENT_DEFINITIONS[id].unit}
                        </span>
                      ))}
                  </div>
                )}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">摄入量（克/毫升）</label>
                  <input
                    className="form-input"
                    type="number"
                    value={onlineGrams}
                    onChange={(e) => setOnlineGrams(e.target.value)}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    setSelectedOnlineItem(null);
                    setImportedFood(null);
                  }}
                >
                  重新选择
                </button>
                <button
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  disabled={saving || importing || !importedFood}
                  onClick={handleConfirmOnlineLog}
                >
                  {saving ? '记录中…' : '确认记录'}
                </button>
              </div>
            </div>
          )}

          {onlineResults.length === 0 && !selectedOnlineItem && onlineQuery.trim() === '' && (
            <div className="empty-hint">
              优先使用 USDA FoodData Central（营养素最全，含各类维生素/微量元素），
              辅以 Open Food Facts 补充包装食品与中文品牌商品数据
            </div>
          )}
        </div>
      )}

      {mode === 'ai' && (
        <div>
          <textarea
            className="form-input"
            placeholder="用文字描述你吃了什么，如：一碗米饭，一份鸡胸肉200g，还喝了一杯奶茶"
            value={aiText}
            onChange={(e) => setAiText(e.target.value)}
            rows={4}
            style={{ resize: 'none', marginBottom: 8, fontFamily: 'inherit' }}
          />
          <button
            className="btn btn-primary"
            style={{ width: '100%', marginBottom: 10 }}
            disabled={aiLoading || !aiText.trim()}
            onClick={handleAiAnalyze}
          >
            {aiLoading ? '分析中…' : '分析成分'}
          </button>

          {aiResults.length > 0 && (
            <div>
              {aiResults.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: 10,
                    borderRadius: 8,
                    background: 'rgba(255,255,255,0.06)',
                    marginBottom: 8,
                    fontSize: 12,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontWeight: 600 }}>{item.name}</span>
                    <span style={{ color: 'rgba(255,255,255,0.5)' }}>约 {item.estimatedGrams}g</span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, color: 'rgba(255,255,255,0.55)' }}>
                    {NUTRIENT_ORDER.filter((id) => item.nutrients[id] !== undefined)
                      .slice(0, 6)
                      .map((id) => (
                        <span key={id}>
                          {NUTRIENT_DEFINITIONS[id].icon} {item.nutrients[id]}
                          {NUTRIENT_DEFINITIONS[id].unit}
                        </span>
                      ))}
                  </div>
                </div>
              ))}
              <button className="btn btn-primary" style={{ width: '100%' }} disabled={saving} onClick={handleConfirmAiLog}>
                {saving ? '记录中…' : `确认记录全部（${aiResults.length}项）`}
              </button>
            </div>
          )}

          {aiResults.length === 0 && !aiLoading && (
            <div className="empty-hint">
              提示：当前使用本地规则分析（食物库匹配），后续可接入真实大模型获得更精准的解析
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function guessMealTypeByHour(): MealType {
  const hour = new Date().getHours();
  if (hour < 10) return 'breakfast';
  if (hour < 15) return 'lunch';
  if (hour < 21) return 'dinner';
  return 'snack';
}
