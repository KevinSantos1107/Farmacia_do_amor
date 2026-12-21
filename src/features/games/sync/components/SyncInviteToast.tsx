import { useState, useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useSyncRoom } from '../useSyncRoom';
import { Heart, X, Check } from 'lucide-react';
import { runTransaction } from 'firebase/firestore';
import { siteDoc } from '../../../../services/firestore/paths';
import { db } from '../../../../services/firebase/config';
import { getTopToastOffset } from '../../../../shared/utils/safeArea';
import { ActionToastCard, ToastMotion } from '../../../../shared/ui/Toast';

export function SyncInviteToast() {
  const navigate = useNavigate();
  const { room, isPlayer, player, p1Id, p2Id, partnerName } = useSyncRoom();

  const isInvited = isPlayer && room?.status === 'inviting' && room.hostId !== player;

  const handleAccept = async () => {
    navigate('/sync');
    const roomId = `${p1Id}_${p2Id}`;
    const ref = siteDoc('sync_rooms', roomId);
    await runTransaction(db, async (t) => {
      const snap = await t.get(ref);
      if (!snap.exists()) return;
      if (snap.data().status !== 'inviting') return;
      t.update(ref, { status: 'choosing', leftBy: null, leftAt: null });
    });
  };

  const handleReject = async () => {
    const roomId = `${p1Id}_${p2Id}`;
    const ref = siteDoc('sync_rooms', roomId);
    await runTransaction(db, async (t) => {
      const snap = await t.get(ref);
      if (!snap.exists()) return;
      if (snap.data().status !== 'inviting') return;
      t.update(ref, { status: 'lobby' });
    });
  };

  const [topOffset, setTopOffset] = useState(() => getTopToastOffset());

  useEffect(() => {
    const updateOffset = () => setTopOffset(getTopToastOffset());
    window.addEventListener('resize', updateOffset);
    window.addEventListener('orientationchange', updateOffset);
    return () => {
      window.removeEventListener('resize', updateOffset);
      window.removeEventListener('orientationchange', updateOffset);
    };
  }, []);

  return (
    <AnimatePresence>
      {isInvited && (
        <ToastMotion
          motionKey="sync-invite-toast"
          from="top"
          style={{ top: topOffset }}
          className="fixed left-1/2 -translate-x-1/2 z-50"
        >
          <ActionToastCard
            icon={<Heart className="w-4 h-4" />}
            title="Convite para jogar"
            description={`${partnerName} te convidou para o Sincronia`}
            secondaryAction={{
              label: 'Recusar',
              icon: <X className="w-3.5 h-3.5" />,
              variant: 'neutral',
              onClick: handleReject,
            }}
            primaryAction={{
              label: 'Aceitar',
              icon: <Check className="w-3.5 h-3.5" />,
              onClick: handleAccept,
            }}
          />
        </ToastMotion>
      )}
    </AnimatePresence>
  );
}
