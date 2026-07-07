import { useEffect, useRef, useState } from 'react';
import { SpriteAnimator } from './SpriteAnimator';
import { pickPetActionFromState } from './petActionLogic';
import { pickPetActionForEvent } from '@shared/petStateAdapter';
import type { InstalledPet, PetAction, PetState } from '@shared/pet';

const DISPLAY_SIZE = 128;
const DRAG_THRESHOLD = 4;

export function PetWindowApp() {
  const [pets, setPets] = useState<InstalledPet[]>([]);
  const [activeState, setActiveState] = useState<PetState | null>(null);
  const [action, setAction] = useState<PetAction>('idle');
  const [bounceKey, setBounceKey] = useState(0);

  const dragging = useRef(false);
  const dragMoved = useRef(false);
  const lastPos = useRef({ x: 0, y: 0 });

  useEffect(() => {
    void bootstrap();

    const offNutrition = window.petApi.onNutritionUpdated(() => {
      // 摄入变化后主进程会重算并推送宠物状态，这里通过 adapter 把"记录了一餐"这个
      // 业务事件转换为宠物 runtime 认识的标准表演动作
      const performAction = pickPetActionForEvent({ type: 'meal-logged' });
      if (performAction) {
        setAction(performAction);
        setBounceKey((k) => k + 1);
        window.setTimeout(() => setAction((prev) => (prev === performAction ? 'idle' : prev)), 1400);
      }
    });

    const offPetState = window.petApi.onPetStateUpdated((state) => {
      setActiveState(state);
    });

    return () => {
      offNutrition();
      offPetState();
    };
  }, []);

  const oneShotActions: PetAction[] = ['eat', 'happy', 'wave', 'special'];

  useEffect(() => {
    if (!activeState) return;
    const nextAction = pickPetActionFromState(activeState.mood, activeState.health);
    // 若正在播放一次性表演动作，不要立刻被常态状态更新打断
    setAction((prev) => (oneShotActions.includes(prev) ? prev : nextAction));
  }, [activeState?.mood, activeState?.health]);

  async function bootstrap() {
    const list = await window.petApi.listInstalledPets();
    setPets(list);
    const state = await window.petApi.getActivePetState();
    setActiveState(state);
  }

  const activePet = pets.find((p) => p.folderId === activeState?.petFolderId) ?? pets[0];

  function handleMouseDown(e: React.MouseEvent) {
    dragging.current = true;
    dragMoved.current = false;
    lastPos.current = { x: e.screenX, y: e.screenY };
  }

  useEffect(() => {
    function handleMouseMove(e: MouseEvent) {
      if (!dragging.current) return;
      const dx = e.screenX - lastPos.current.x;
      const dy = e.screenY - lastPos.current.y;
      if (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD) {
        dragMoved.current = true;
      }
      if (dragMoved.current) {
        void window.petApi.dragPetWindow(dx, dy);
        lastPos.current = { x: e.screenX, y: e.screenY };
      }
    }

    function handleMouseUp() {
      if (dragging.current && !dragMoved.current) {
        // 视为一次点击，非拖拽
        void window.petApi.toggleQuickPanel();
      }
      dragging.current = false;
      dragMoved.current = false;
    }

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  if (!activePet) {
    return (
      <div
        onMouseDown={handleMouseDown}
        style={{
          width: DISPLAY_SIZE,
          height: DISPLAY_SIZE,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
          color: '#fff',
          fontSize: 12,
          textAlign: 'center',
          cursor: 'pointer',
        }}
      >
        <div style={{ fontSize: 40 }}>🐾</div>
        <div>点击添加宠物</div>
      </div>
    );
  }

  return (
    <div
      onMouseDown={handleMouseDown}
      style={{
        width: DISPLAY_SIZE,
        height: DISPLAY_SIZE,
        position: 'relative',
        cursor: 'grab',
      }}
      title={activeState?.nickname ?? activePet.manifest.displayName}
    >
      <div
        key={bounceKey}
        style={{
          width: '100%',
          height: '100%',
          animation: action === 'happy' ? 'pet-bounce 0.6s ease-in-out infinite' : undefined,
        }}
      >
        <SpriteAnimator
          petId={activePet.folderId}
          manifest={activePet.manifest}
          spritesheetUrl={activePet.spritesheetUrl}
          action={action}
          displaySize={DISPLAY_SIZE}
        />
      </div>

      {activeState && (
        <div
          style={{
            position: 'absolute',
            bottom: -6,
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            gap: 4,
          }}
        >
          <MiniBar label="心情" value={activeState.mood} color="#ffb703" />
          <MiniBar label="健康" value={activeState.health} color="#38b000" />
        </div>
      )}

      <style>{`
        @keyframes pet-bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
      `}</style>
    </div>
  );
}

function MiniBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div
      title={`${label} ${Math.round(value)}`}
      style={{
        width: 36,
        height: 5,
        borderRadius: 3,
        background: 'rgba(0,0,0,0.25)',
        overflow: 'hidden',
      }}
    >
      <div style={{ width: `${value}%`, height: '100%', background: color }} />
    </div>
  );
}
