import { useCallback, useEffect, useState } from 'react';
import type { UserProfile } from '@shared/profile';
import type { DailyThresholds } from '@shared/nutrients';
import type { DailySummary } from '../petApiTypes';

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function useNutritionData() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [thresholds, setThresholds] = useState<DailyThresholds | null>(null);
  const [summary, setSummary] = useState<DailySummary | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    const p = await window.petApi.getProfile();
    setProfile(p);
    if (p) {
      const t = await window.petApi.computeThresholds(p);
      setThresholds(t);
    } else {
      setThresholds(null);
    }
    const s = await window.petApi.getDailySummary(todayStr());
    setSummary(s);
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload();
    const off = window.petApi.onNutritionUpdated((payload) => {
      setSummary(payload);
    });
    return off;
  }, [reload]);

  return { profile, thresholds, summary, loading, reload };
}
