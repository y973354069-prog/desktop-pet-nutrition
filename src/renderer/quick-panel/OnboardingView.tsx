import { useState } from 'react';
import type { ActivityLevel, Gender, StandardTier } from '@shared/profile';
import { ACTIVITY_LEVEL_LABELS, STANDARD_TIER_LABELS, STANDARD_TIER_DESCRIPTIONS } from '@shared/profile';
import { NUTRIENT_DEFINITIONS, NUTRIENT_ORDER } from '@shared/nutrients';

interface OnboardingViewProps {
  onCompleted: () => void;
}

const GENDER_LABELS: Record<Gender, string> = { male: '男', female: '女', other: '其他' };

export function OnboardingView({ onCompleted }: OnboardingViewProps) {
  const [step, setStep] = useState(0);
  const [heightCm, setHeightCm] = useState('170');
  const [weightKg, setWeightKg] = useState('60');
  const [age, setAge] = useState('25');
  const [gender, setGender] = useState<Gender>('male');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('light');
  const [standardTier, setStandardTier] = useState<StandardTier>('healthy');
  const [enabledExtra, setEnabledExtra] = useState<string[]>(
    NUTRIENT_ORDER.filter((id) => NUTRIENT_DEFINITIONS[id].category === 'extra')
  );
  const [saving, setSaving] = useState(false);

  const extraNutrients = NUTRIENT_ORDER.filter((id) => NUTRIENT_DEFINITIONS[id].category === 'extra');

  function toggleExtra(id: string) {
    setEnabledExtra((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function handleSubmit() {
    setSaving(true);
    try {
      await window.petApi.saveProfile({
        heightCm: parseFloat(heightCm) || 170,
        weightKg: parseFloat(weightKg) || 60,
        age: parseInt(age, 10) || 25,
        gender,
        activityLevel,
        standardTier,
        enabledExtraNutrients: enabledExtra,
      });
      onCompleted();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>欢迎使用桌宠饮食健康 🐾</div>
        <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)' }}>
          第 {step + 1} / 3 步，先来了解一下你，才能给出合适的营养标准
        </div>
      </div>

      {step === 0 && (
        <div>
          <div className="form-group">
            <label className="form-label">身高 (cm)</label>
            <input className="form-input" type="number" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">体重 (kg)</label>
            <input className="form-input" type="number" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">年龄</label>
            <input className="form-input" type="number" value={age} onChange={(e) => setAge(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">性别</label>
            <div className="option-grid" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
              {(Object.keys(GENDER_LABELS) as Gender[]).map((g) => (
                <div
                  key={g}
                  className={`option-card ${gender === g ? 'selected' : ''}`}
                  onClick={() => setGender(g)}
                >
                  {GENDER_LABELS[g]}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {step === 1 && (
        <div>
          <div className="form-group">
            <label className="form-label">运动量档位</label>
            <div className="option-grid">
              {(Object.keys(ACTIVITY_LEVEL_LABELS) as ActivityLevel[]).map((level) => (
                <div
                  key={level}
                  className={`option-card ${activityLevel === level ? 'selected' : ''}`}
                  onClick={() => setActivityLevel(level)}
                >
                  {ACTIVITY_LEVEL_LABELS[level]}
                </div>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">饮食标准档位</label>
            {(Object.keys(STANDARD_TIER_LABELS) as StandardTier[]).map((tier) => (
              <div
                key={tier}
                className={`option-card ${standardTier === tier ? 'selected' : ''}`}
                style={{ textAlign: 'left', marginBottom: 8 }}
                onClick={() => setStandardTier(tier)}
              >
                <div style={{ fontWeight: 600, marginBottom: 2 }}>{STANDARD_TIER_LABELS[tier]}</div>
                <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.55)' }}>
                  {STANDARD_TIER_DESCRIPTIONS[tier]}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {step === 2 && (
        <div>
          <div className="form-group">
            <label className="form-label">
              选择需要额外关注的成分（六大营养素/水/游离糖始终展示）
            </label>
            {extraNutrients.map((id) => {
              const def = NUTRIENT_DEFINITIONS[id];
              const checked = enabledExtra.includes(id);
              return (
                <div
                  key={id}
                  className={`option-card ${checked ? 'selected' : ''}`}
                  style={{ textAlign: 'left', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 8 }}
                  onClick={() => toggleExtra(id)}
                >
                  <span>{def.icon}</span>
                  <span style={{ flex: 1 }}>{def.name}</span>
                  <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)' }}>{checked ? '已选' : ''}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
        {step > 0 && (
          <button className="btn btn-secondary" onClick={() => setStep((s) => s - 1)}>
            上一步
          </button>
        )}
        {step < 2 && (
          <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => setStep((s) => s + 1)}>
            下一步
          </button>
        )}
        {step === 2 && (
          <button className="btn btn-primary" style={{ flex: 1 }} disabled={saving} onClick={handleSubmit}>
            {saving ? '保存中…' : '完成设置'}
          </button>
        )}
      </div>
    </div>
  );
}
