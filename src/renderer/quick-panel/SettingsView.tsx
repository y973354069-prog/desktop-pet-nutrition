import { useState } from 'react';
import type { UserProfile, ActivityLevel, Gender, StandardTier } from '@shared/profile';
import { ACTIVITY_LEVEL_LABELS, STANDARD_TIER_LABELS, STANDARD_TIER_DESCRIPTIONS } from '@shared/profile';
import { NUTRIENT_DEFINITIONS, NUTRIENT_ORDER, NUTRIENT_GROUP_ORDER, NUTRIENT_GROUP_LABELS } from '@shared/nutrients';

interface SettingsViewProps {
  profile: UserProfile;
  onSaved: () => void;
}

const GENDER_LABELS: Record<Gender, string> = { male: '男', female: '女', other: '其他' };

export function SettingsView({ profile, onSaved }: SettingsViewProps) {
  const [heightCm, setHeightCm] = useState(String(profile.heightCm));
  const [weightKg, setWeightKg] = useState(String(profile.weightKg));
  const [age, setAge] = useState(String(profile.age));
  const [gender, setGender] = useState<Gender>(profile.gender);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(profile.activityLevel);
  const [standardTier, setStandardTier] = useState<StandardTier>(profile.standardTier);
  const [enabledExtra, setEnabledExtra] = useState<string[]>(profile.enabledExtraNutrients);
  const [saving, setSaving] = useState(false);

  const extraNutrients = NUTRIENT_ORDER.filter((id) => NUTRIENT_DEFINITIONS[id].category === 'extra');
  const extraGroups = NUTRIENT_GROUP_ORDER.map((group) => ({
    group,
    label: NUTRIENT_GROUP_LABELS[group],
    ids: extraNutrients.filter((id) => NUTRIENT_DEFINITIONS[id].group === group),
  })).filter((g) => g.ids.length > 0);

  function toggleExtra(id: string) {
    setEnabledExtra((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function handleSave() {
    setSaving(true);
    try {
      await window.petApi.saveProfile({
        heightCm: parseFloat(heightCm) || profile.heightCm,
        weightKg: parseFloat(weightKg) || profile.weightKg,
        age: parseInt(age, 10) || profile.age,
        gender,
        activityLevel,
        standardTier,
        enabledExtraNutrients: enabledExtra,
      });
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  return (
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
            <div key={g} className={`option-card ${gender === g ? 'selected' : ''}`} onClick={() => setGender(g)}>
              {GENDER_LABELS[g]}
            </div>
          ))}
        </div>
      </div>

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
            <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.55)' }}>{STANDARD_TIER_DESCRIPTIONS[tier]}</div>
          </div>
        ))}
      </div>

      <div className="form-group">
        <label className="form-label">额外关注的成分</label>
        <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.45)', marginBottom: 8 }}>
          维生素/微量元素已细分为具体项目（如维生素A、钙、铁等），可按需勾选关注，未勾选的仍会在记录时统计但不重点展示
        </div>
        {extraGroups.map(({ group, label, ids }) => {
          const allChecked = ids.every((id) => enabledExtra.includes(id));
          return (
            <div key={group} style={{ marginBottom: 10 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: 11,
                  fontWeight: 600,
                  color: 'rgba(255,255,255,0.6)',
                  marginBottom: 6,
                }}
              >
                <span>{label}</span>
                <span
                  style={{ cursor: 'pointer', color: '#6fd8ff', fontWeight: 400 }}
                  onClick={() =>
                    setEnabledExtra((prev) =>
                      allChecked ? prev.filter((x) => !ids.includes(x as (typeof ids)[number])) : Array.from(new Set([...prev, ...ids]))
                    )
                  }
                >
                  {allChecked ? '取消全选' : '全选'}
                </span>
              </div>
              <div className="option-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                {ids.map((id) => {
                  const def = NUTRIENT_DEFINITIONS[id];
                  const checked = enabledExtra.includes(id);
                  return (
                    <div
                      key={id}
                      className={`option-card ${checked ? 'selected' : ''}`}
                      style={{ textAlign: 'left', display: 'flex', alignItems: 'center', gap: 6, padding: '6px 8px' }}
                      onClick={() => toggleExtra(id)}
                    >
                      <span>{def.icon}</span>
                      <span style={{ flex: 1, fontSize: 12 }}>{def.name}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <button className="btn btn-primary" style={{ width: '100%' }} disabled={saving} onClick={handleSave}>
        {saving ? '保存中…' : '保存设置'}
      </button>
    </div>
  );
}
