/**
 * WordDuelInviteToast
 *
 * Toast padronizado de convite para o Modo Duelo.
 */

import { useState, useEffect, useMemo } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { updateDoc, serverTimestamp } from 'firebase/firestore';
import { Swords, X, Check } from 'lucide-react';
import { siteDoc, getCurrentSiteId } from '../../../services/firestore/paths';
import { subscribeToWordDuelRoom } from './wordDuelService';
import { useSiteConfigStore } from '../../../store/siteConfigStore';
import { usePlayerIdentityStore } from '../../../store/usePlayerIdentityStore';
import { getPlayerIds, getPlayerDisplayName } from '../../auth/playerIds';
import { getTopToastOffset } from '../../../shared/utils/safeArea';
import { ActionToastCard, ToastMotion } from '../../../shared/ui/Toast';
import type { WordDuelRoom } from './types';

export function WordDuelInviteToast() {
  const navigate = useNavigate();
  const config = useSiteConfigStore((s) => s.config);
  const myPlayerId = usePlayerIdentityStore((s) => s.player);

  const { p1Id, p2Id } = useMemo(() => getPlayerIds(config), [config]);
  const roomId = `${p1Id}_${p2Id}`;
  const isPlayer = myPlayerId === p1Id || myPlayerId === p2Id;
  const isP1 = myPlayerId === p1Id;
  const partnerId = isP1 ? p2Id : p1Id;
  const partnerName = getPlayerDisplayName(partnerId, config);

  const [room, setRoom] = useState<WordDuelRoom | null>(null);
  const [topOffset, setTopOffset] = useState(() => getTopToastOffset());

  useEffect(() => {
    if (!isPlayer || !roomId) return;
    const siteId = getCurrentSiteId();
    return subscribeToWordDuelRoom(roomId, siteId, (updatedRoom) => {
      setRoom(updatedRoom);
    });
  }, [isPlayer, roomId]);

  useEffect(() => {
    const updateOffset = () => setTopOffset(getTopToastOffset());
    window.addEventListener('resize', updateOffset);
    window.addEventListener('orientationchange', updateOffset);
    return () => {
      window.removeEventListener('resize', updateOffset);
      window.removeEventListener('orientationchange', updateOffset);
    };
  }, []);

  const isInvited =
    isPlayer &&
    room?.status === 'inviting' &&
    room.hostId !== myPlayerId;

  const handleAccept = async () => {
    navigate('/word-duel');
    const siteId = getCurrentSiteId();
    const docRef = siteDoc('word_duel_rooms', roomId, siteId);
    try {
      await updateDoc(docRef, {
        status: 'waiting_words',
        inviteExpiresAt: null,
        leftBy: null,
        leftAt: null,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // se a sala foi cancelada entre o clique e o update, tudo bem
    }
  };

  const handleReject = async () => {
    const siteId = getCurrentSiteId();
    const docRef = siteDoc('word_duel_rooms', roomId, siteId);
    try {
      await updateDoc(docRef, {
        status: 'lobby',
        inviteExpiresAt: null,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // best-effort
    }
  };

  return (
    <AnimatePresence>
      {isInvited && (
        <ToastMotion
          motionKey="word-duel-invite-toast"
          from="top"
          style={{ top: topOffset }}
          className="fixed left-1/2 -translate-x-1/2 z-50"
        >
          <ActionToastCard
            icon={<Swords className="w-4 h-4" />}
            title="Desafio de Palavras"
            description={`${partnerName} te chamou para um duelo`}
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
