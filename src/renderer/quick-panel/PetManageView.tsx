import { useEffect, useState } from 'react';
import type { InstalledPet, PetState } from '@shared/pet';

export function PetManageView() {
  const [pets, setPets] = useState<InstalledPet[]>([]);
  const [activeState, setActiveState] = useState<PetState | null>(null);
  const [loading, setLoading] = useState(true);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    void reload();
  }, []);

  async function reload() {
    setLoading(true);
    const list = await window.petApi.listInstalledPets();
    setPets(list);
    const state = await window.petApi.getActivePetState();
    setActiveState(state);
    setLoading(false);
  }

  async function handleActivate(folderId: string) {
    const state = await window.petApi.setActivePet(folderId);
    setActiveState(state);
  }

  async function handleImport() {
    setImportError(null);
    setImporting(true);
    try {
      const result = await window.petApi.importPetFromFolder();
      if (result && !result.ok) {
        setImportError(result.error);
        return;
      }
      if (result) {
        await reload();
      }
    } finally {
      setImporting(false);
    }
  }

  async function handleImportZip() {
    setImportError(null);
    setImporting(true);
    try {
      const result = await window.petApi.importPetFromZip();
      if (result && !result.ok) {
        setImportError(result.error);
        return;
      }
      if (result) {
        await reload();
      }
    } finally {
      setImporting(false);
    }
  }

  async function handleDelete(folderId: string) {
    await window.petApi.deletePet(folderId);
    await reload();
  }

  async function handleRenameConfirm(folderId: string) {
    if (renameValue.trim()) {
      await window.petApi.updatePetNickname(folderId, renameValue.trim());
    }
    setRenamingId(null);
    await reload();
  }

  return (
    <div>
      <div style={{ marginBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
        <div style={{ fontSize: 13, fontWeight: 600 }}>我的宠物（{pets.length}）</div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="btn btn-primary" onClick={handleImportZip} disabled={importing}>
            + 导入 zip
          </button>
          <button className="btn" onClick={handleImport} disabled={importing}>
            导入文件夹
          </button>
        </div>
      </div>

      <div
        style={{
          fontSize: 10,
          color: 'rgba(255,255,255,0.45)',
          marginBottom: 12,
          lineHeight: 1.6,
        }}
      >
        支持导入社区分发的宠物素材 .zip 压缩包（下载即导入，无需手动解压），
        也支持直接选择素材文件夹（含 pet.json + 雪碧图，或仅一张裸图片）。
        标准宠物包结构：<code>pet.json</code> + <code>spritesheet.webp</code>。
        也可以直接把宠物文件夹拷贝到应用的宠物目录中，重新打开面板即可自动识别。
      </div>

      {importError && (
        <div
          style={{
            fontSize: 11,
            color: '#ff8a8a',
            background: 'rgba(255,80,80,0.12)',
            border: '1px solid rgba(255,80,80,0.3)',
            borderRadius: 8,
            padding: '8px 10px',
            marginBottom: 12,
            lineHeight: 1.6,
          }}
        >
          导入失败：{importError}
        </div>
      )}

      {loading && <div className="empty-hint">加载中…</div>}

      {!loading && pets.length === 0 && (
        <div className="empty-hint">还没有宠物，点击"导入宠物"添加第一个吧</div>
      )}

      {pets.map((pet) => {
        const isActive = activeState?.petFolderId === pet.folderId;
        return (
          <div
            key={pet.folderId}
            className={`pet-card ${isActive ? 'active' : ''}`}
            onClick={() => !isActive && handleActivate(pet.folderId)}
          >
            <div
              className="pet-thumb"
              style={{ backgroundImage: `url(${pet.spritesheetUrl})`, backgroundSize: '300%' }}
            />
            <div className="pet-meta">
              {renamingId === pet.folderId ? (
                <input
                  className="form-input"
                  style={{ padding: '2px 6px', fontSize: 11 }}
                  autoFocus
                  value={renameValue}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => setRenameValue(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleRenameConfirm(pet.folderId)}
                  onBlur={() => handleRenameConfirm(pet.folderId)}
                />
              ) : (
                <div className="pet-name">{pet.manifest.displayName}</div>
              )}
              <div className="pet-sub">
                {isActive ? `当前形象 · Lv.${activeState?.level ?? 1}` : '点击切换为当前形象'}
              </div>
            </div>
            <button
              className="icon-btn"
              onClick={(e) => {
                e.stopPropagation();
                setRenamingId(pet.folderId);
                setRenameValue(pet.manifest.displayName);
              }}
            >
              ✎
            </button>
            <button
              className="icon-btn"
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(pet.folderId);
              }}
            >
              🗑
            </button>
          </div>
        );
      })}

      {activeState && (
        <div
          style={{
            marginTop: 16,
            padding: 12,
            borderRadius: 10,
            background: 'rgba(255,255,255,0.05)',
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8 }}>养成状态</div>
          <StatRow label="心情" value={activeState.mood} color="#ffb703" />
          <StatRow label="健康" value={activeState.health} color="#38b000" />
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', marginTop: 6 }}>
            等级 Lv.{activeState.level} · 累计达标 {activeState.streakDays} 天
          </div>
        </div>
      )}
    </div>
  );
}

function StatRow({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div style={{ marginBottom: 6 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
        <span>{label}</span>
        <span>{Math.round(value)}</span>
      </div>
      <div className="nutrient-bar-track">
        <div className="nutrient-bar-fill" style={{ width: `${value}%`, background: color }} />
      </div>
    </div>
  );
}
