/**
 * api/word-duel-guess.ts
 *
 * Vercel Serverless Function:
 * Processa uma tentativa (palpite) de um jogador no modo duelo.
 *
 * Totalmente autocontido para compatibilidade garantida com Node ESM da Vercel.
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { initializeApp, getApps, cert, type App } from 'firebase-admin/app';
import { getFirestore, FieldValue, type Firestore } from 'firebase-admin/firestore';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import fs from 'fs';
import path from 'path';

// ── 1. Auth Helper ─────────────────────────────────────────────
const GOOGLE_JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const JWKS = createRemoteJWKSet(new URL(GOOGLE_JWKS_URL));

interface VerifiedAuth {
  uid: string;
  isAdminForSite: (siteId: string) => boolean;
}

async function verifyAuthToken(authHeaderOrToken: string | undefined): Promise<VerifiedAuth | null> {
  if (!authHeaderOrToken || typeof authHeaderOrToken !== 'string') return null;
  const token = authHeaderOrToken.startsWith('Bearer ') ? authHeaderOrToken.slice(7).trim() : authHeaderOrToken.trim();
  if (!token) return null;

  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID;
  if (!projectId) {
    console.error('[word-duel-guess] FIREBASE_PROJECT_ID não definido.');
    return null;
  }
  try {
    const verified = await jwtVerify(token, JWKS, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
    });
    const payload = verified.payload as Record<string, unknown>;
    const uid = typeof payload.sub === 'string' ? payload.sub : '';
    if (!uid) return null;

    const firebaseClaim = payload.firebase as { sign_in_provider?: string } | undefined;
    const isNonAnonEmail =
      typeof payload.email === 'string' &&
      payload.email.length > 0 &&
      firebaseClaim?.sign_in_provider !== 'anonymous';
    const role = payload.role;
    const claimSiteId = payload.siteId;

    return {
      uid,
      isAdminForSite: (siteId: string) =>
        isNonAnonEmail && (role === 'super_admin' || (role === 'site_admin' && claimSiteId === siteId)),
    };
  } catch {
    return null;
  }
}

// ── 2. Firebase Admin ──────────────────────────────────────────
let adminApp: App | null = null;
let adminDb: Firestore | null = null;

function getAdminFirestore(): Firestore {
  if (adminDb) return adminDb;
  const existingApps = getApps();
  if (existingApps.length > 0) {
    adminApp = existingApps[0];
  } else {
    // 1. Variável de ambiente (Vercel Production)
    const envServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (envServiceAccount) {
      const parsed = typeof envServiceAccount === 'string' ? JSON.parse(envServiceAccount) : envServiceAccount;
      if (parsed && typeof parsed.private_key === 'string') {
        parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
      }
      adminApp = initializeApp({
        credential: cert(parsed),
        projectId: parsed.project_id || process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID,
      });
    } else {
      // 2. Chave de serviço local (desenvolvimento localhost)
      const cwd = process.cwd();
      const localPaths = [
        path.join(cwd, 'scripts', 'serviceAccountKey.json'),
        path.join(cwd, 'serviceAccountKey.json'),
      ];
      let loaded = false;
      for (const p of localPaths) {
        if (fs.existsSync(p)) {
          try {
            const parsed = JSON.parse(fs.readFileSync(p, 'utf-8'));
            adminApp = initializeApp({
              credential: cert(parsed),
              projectId: parsed.project_id || process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID,
            });
            loaded = true;
            break;
          } catch (e) {
            console.warn(`Falha ao ler chave de serviço local de ${p}:`, e);
          }
        }
      }
      if (!loaded) {
        const envProjectId = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID;
        if (!envProjectId) {
          throw new Error('FIREBASE_PROJECT_ID não definido nas variáveis de ambiente.');
        }
        adminApp = initializeApp({
          projectId: envProjectId,
        });
      }
    }
  }
  if (!adminApp) {
    throw new Error('Falha ao inicializar Firebase Admin App.');
  }
  adminDb = getFirestore(adminApp);
  return adminDb;
}

// ── 3. Dicionário & Avaliação ─────────────────────────────────
let cachedWords: Set<string> | null = null;

function loadDictionary(): Set<string> {
  if (cachedWords) return cachedWords;
  const cwd = process.cwd();
  const candidates = [
    path.join(cwd, 'public', 'pt-5-letters.json'),
    path.resolve(cwd, 'public', 'pt-5-letters.json'),
  ];
  let rawData = '';
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      rawData = fs.readFileSync(p, 'utf-8');
      break;
    }
  }
  if (!rawData) {
    throw new Error('Arquivo pt-5-letters.json não encontrado no servidor.');
  }
  const list: string[] = JSON.parse(rawData);
  cachedWords = new Set(list.map((w) => w.toUpperCase().trim()));
  return cachedWords;
}

function normalizeWordServer(w: string): string {
  if (!w || typeof w !== 'string') return '';
  return w
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z]/g, '');
}

function isValidWord(word: string): boolean {
  const norm = normalizeWordServer(word);
  if (norm.length !== 5) return false;
  return loadDictionary().has(norm);
}

export type LetterState = 'correct' | 'present' | 'absent';

function evaluateGuessServer(guess: string, answer: string): LetterState[] {
  const result: LetterState[] = Array(answer.length).fill('absent');
  const answerArr = answer.split('');
  const guessArr = guess.split('');

  // 1ª passagem: corretas (verdes)
  guessArr.forEach((l, i) => {
    if (l === answerArr[i]) {
      result[i] = 'correct';
      answerArr[i] = '*';
    }
  });

  // 2ª passagem: presentes (amarelas)
  guessArr.forEach((l, i) => {
    if (result[i] === 'correct') return;
    const idx = answerArr.indexOf(l);
    if (idx !== -1) {
      result[i] = 'present';
      answerArr[idx] = '*';
    }
  });

  return result;
}

// ── 4. Cache curto de vínculo & Placar Diário ──────────────────
const VERIFIED_LINK_TTL_MS = 60_000;
const verifiedPlayerCache = new Map<string, number>();

function getVerifiedCacheKey(uid: string, siteId: string, player: string): string {
  return `${uid}:${siteId}:${player}`;
}

function getDailyScoreDateKeyServer(now: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);

    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;

    if (year && month && day) {
      return `${year}-${month}-${day}`;
    }
  } catch {
    // Fallback seguro UTC-3
  }
  const shifted = new Date(now.getTime() - 3 * 60 * 60 * 1000);
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}-${String(shifted.getUTCDate()).padStart(2, '0')}`;
}

interface DailyScoreRecord {
  date: string;
  p1Wins: number;
  p2Wins: number;
  previousP1Wins: number;
  previousP2Wins: number;
  lastWinnerId: string | null;
  updatedAt: number;
}

// ── 5. Handler Principal ───────────────────────────────────────
interface GuessBody {
  idToken?: string;
  roomId?: string;
  player?: string;
  guess?: string;
  siteId?: string;
  warmup?: boolean;
}

const SAFE_DOC_ID_RE = /^[a-zA-Z0-9_-]{1,100}$/;

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'method_not_allowed' });
    return;
  }

  const authHeader = req.headers.authorization;
  const body = (req.body || {}) as GuessBody;
  const token = body.idToken || authHeader;

  // 1. Validação de autenticação (também aquece JWKS no warmup)
  const auth = await verifyAuthToken(token);
  if (!auth) {
    res.status(401).json({ error: 'unauthorized' });
    return;
  }

  // Pré-carrega dicionário e Firestore em memória após auth válido
  loadDictionary();
  const db = getAdminFirestore();

  const { roomId, player, guess, siteId, warmup } = body;

  const isSiteLayout = process.env.DATA_LAYOUT === 'site' || process.env.VITE_DATA_LAYOUT === 'site';
  const resolvedSiteId = siteId || process.env.SITE_ID || process.env.VITE_SITE_ID || 'meu-site';

  // Verifica vínculo uid -> player (com cache de 60s em memória para evitar 2 reads sequenciais por palpite)
  const verifyPlayerLink = async (): Promise<'ok' | 'forbidden_player_mismatch' | 'token_revoked'> => {
    if (!player || auth.isAdminForSite(resolvedSiteId)) return 'ok';
    const cacheKey = getVerifiedCacheKey(auth.uid, resolvedSiteId, player);
    const cachedUntil = verifiedPlayerCache.get(cacheKey);
    if (cachedUntil && cachedUntil > Date.now()) {
      return 'ok';
    }

    const linkDocRef = isSiteLayout
      ? db.collection('sites').doc(resolvedSiteId).collection('player_links').doc(auth.uid)
      : db.collection('player_links').doc(auth.uid);

    const linkSnap = await linkDocRef.get();
    const linkData = linkSnap.exists ? linkSnap.data() : null;
    if (!linkData || linkData.player !== player) {
      return 'forbidden_player_mismatch';
    }

    if (typeof linkData.tokenId === 'string' && linkData.tokenId) {
      const tokenDocRef = isSiteLayout
        ? db.collection('sites').doc(resolvedSiteId).collection('player_tokens').doc(linkData.tokenId)
        : db.collection('player_tokens').doc(linkData.tokenId);
      const tokenSnap = await tokenDocRef.get();
      if (!tokenSnap.exists || tokenSnap.data()?.player !== player) {
        return 'token_revoked';
      }
    }

    verifiedPlayerCache.set(cacheKey, Date.now() + VERIFIED_LINK_TTL_MS);
    return 'ok';
  };

  if (warmup === true) {
    if (player && typeof player === 'string' && SAFE_DOC_ID_RE.test(player)) {
      try {
        await verifyPlayerLink();
      } catch {
        // best-effort no warmup
      }
    }
    res.status(200).json({ success: true, warmed: true });
    return;
  }

  if (!roomId || typeof roomId !== 'string' || !player || typeof player !== 'string') {
    res.status(400).json({ error: 'missing_parameters' });
    return;
  }

  if (!SAFE_DOC_ID_RE.test(roomId)) {
    res.status(400).json({ error: 'invalid_room_id' });
    return;
  }

  if (siteId !== undefined && siteId !== '' && (typeof siteId !== 'string' || !SAFE_DOC_ID_RE.test(siteId))) {
    res.status(400).json({ error: 'invalid_site_id' });
    return;
  }

  const roomParts = roomId.split('_');
  const p1Id = roomParts[0];
  const p2Id = roomParts[1];

  if (roomParts.length !== 2 || !p1Id || !p2Id || (player !== p1Id && player !== p2Id)) {
    res.status(400).json({ error: 'invalid_player_for_room' });
    return;
  }

  // 2. Normalização e validação de dicionário do palpite
  const normalizedGuess = normalizeWordServer(guess || '');
  if (normalizedGuess.length !== 5) {
    res.status(400).json({ error: 'invalid_guess_length' });
    return;
  }

  if (!isValidWord(normalizedGuess)) {
    res.status(400).json({ error: 'word_not_in_dictionary' });
    return;
  }

  // Verifica vínculo real uid -> player em player_links para jogadores não-admin (com cache warm de 60s).
  try {
    const linkStatus = await verifyPlayerLink();
    if (linkStatus === 'forbidden_player_mismatch') {
      console.warn(`[word-duel-guess] player_links not found or mismatch for uid=${auth.uid}, player=${player}`);
      res.status(403).json({ error: 'forbidden_player_mismatch' });
      return;
    }
    if (linkStatus === 'token_revoked') {
      res.status(403).json({ error: 'token_revoked' });
      return;
    }
  } catch (linkErr: unknown) {
    const msg = linkErr instanceof Error ? linkErr.message : String(linkErr);
    console.error(`[word-duel-guess] Erro ao validar player_links uid=${auth.uid}:`, msg);
    res.status(403).json({ error: 'forbidden_player_mismatch', detail: 'Não foi possível verificar o vínculo do jogador. Verifique FIREBASE_SERVICE_ACCOUNT.' });
    return;
  }

  const roomDocRef = isSiteLayout
    ? db.collection('sites').doc(resolvedSiteId).collection('word_duel_rooms').doc(roomId)
    : db.collection('word_duel_rooms').doc(roomId);

  const secretsDocRef = isSiteLayout
    ? db.collection('sites').doc(resolvedSiteId).collection('word_duel_secrets').doc(roomId)
    : db.collection('word_duel_secrets').doc(roomId);

  const presenceDocRef = isSiteLayout
    ? db.collection('sites').doc(resolvedSiteId).collection('sync_presence').doc(roomId)
    : db.collection('sync_presence').doc(roomId);

  try {
    let responseResult: {
      success: boolean;
      states: LetterState[];
      row: { letter: string; state: LetterState }[];
      isWin: boolean;
      currentTurn: string;
      status: string;
      winnerId: string | null;
      p1RevealedWord?: string | null;
      p2RevealedWord?: string | null;
      dailyScore?: DailyScoreRecord;
    } | null = null;

    let transactionError: { status: number; message: string; error: string } | null = null;

    await db.runTransaction(async (t) => {
      const [roomSnap, secretsSnap, presenceSnap] = await Promise.all([
        t.get(roomDocRef),
        t.get(secretsDocRef),
        t.get(presenceDocRef),
      ]);

      if (!roomSnap.exists || !secretsSnap.exists) {
        transactionError = { status: 404, message: 'Sala não encontrada', error: 'room_not_found' };
        return;
      }

      const roomData = roomSnap.data() || {};
      const secretsData = secretsSnap.data() || {};

      if (roomData.status !== 'dueling') {
        transactionError = { status: 400, message: 'A rodada não está ativa para palpites', error: 'not_in_dueling_state' };
        return;
      }

      // Validação estrita de turno
      if (roomData.currentTurn !== player) {
        transactionError = { status: 403, message: 'Não é o seu turno', error: 'not_your_turn' };
        return;
      }

      const isP1 = player === p1Id;
      const targetSecret = isP1 ? secretsData.p2Secret : secretsData.p1Secret;

      if (!targetSecret || typeof targetSecret !== 'string' || targetSecret.length !== 5) {
        transactionError = { status: 500, message: 'Palavra secreta não configurada', error: 'secret_missing' };
        return;
      }

      // Avaliação do palpite contra o alvo do adversário
      const states = evaluateGuessServer(normalizedGuess, targetSecret);
      const row = normalizedGuess.split('').map((letter, i) => ({
        letter,
        state: states[i],
      }));

      const isWin = states.every((s) => s === 'correct');

      const p1Guesses = Array.isArray(roomData.p1Guesses) ? [...roomData.p1Guesses] : [];
      const p2Guesses = Array.isArray(roomData.p2Guesses) ? [...roomData.p2Guesses] : [];

      if (isP1) {
        p1Guesses.push(row);
      } else {
        p2Guesses.push(row);
      }

      const nextTurn = isP1 ? p2Id : p1Id;

      if (isWin) {
        // Vitória: encerra a rodada, revela ambas as palavras e atualiza o placar do dia.
        // Regra de virada de dia: se os jogadores atravessaram a meia-noite online/jogando
        // (sessão contínua < 12h com presença ativa), o placar continua contando até ambos
        // fecharem o site; só reinicia em um novo dia após ambos terem saído.
        const p1Revealed = secretsData.p1Secret || null;
        const p2Revealed = secretsData.p2Secret || null;

        const todayKey = getDailyScoreDateKeyServer();
        const nowMs = Date.now();
        const existingScore = roomData.dailyScore as Partial<DailyScoreRecord> | undefined;
        const isSameDay = existingScore?.date === todayKey;
        const presenceData = presenceSnap.exists ? presenceSnap.data() || {} : {};
        const p1LastSeen = (presenceData.lastSeen as Record<string, number> | undefined)?.[p1Id];
        const p2LastSeen = (presenceData.lastSeen as Record<string, number> | undefined)?.[p2Id];
        const p1State = (presenceData.presence as Record<string, string> | undefined)?.[p1Id];
        const p2State = (presenceData.presence as Record<string, string> | undefined)?.[p2Id];
        const anyPlayerActive =
          (!!p1State && p1State !== 'offline' && typeof p1LastSeen === 'number' && nowMs - p1LastSeen <= 60_000) ||
          (!!p2State && p2State !== 'offline' && typeof p2LastSeen === 'number' && nowMs - p2LastSeen <= 60_000);
        const isRecentScore =
          typeof existingScore?.updatedAt === 'number' && nowMs - existingScore.updatedAt <= 12 * 60 * 60 * 1000;
        const hasCarryOverPoints =
          ((typeof existingScore?.p1Wins === 'number' && existingScore.p1Wins > 0) ||
            (typeof existingScore?.p2Wins === 'number' && existingScore.p2Wins > 0)) &&
          anyPlayerActive &&
          isRecentScore;

        const keepExistingScore = isSameDay || hasCarryOverPoints;
        const effectiveScoreDate = isSameDay ? todayKey : (hasCarryOverPoints && existingScore?.date ? existingScore.date : todayKey);
        const baseP1 = keepExistingScore && typeof existingScore?.p1Wins === 'number' && existingScore.p1Wins >= 0
          ? existingScore.p1Wins
          : 0;
        const baseP2 = keepExistingScore && typeof existingScore?.p2Wins === 'number' && existingScore.p2Wins >= 0
          ? existingScore.p2Wins
          : 0;

        const dailyScore: DailyScoreRecord = {
          date: effectiveScoreDate,
          p1Wins: isP1 ? baseP1 + 1 : baseP1,
          p2Wins: isP1 ? baseP2 : baseP2 + 1,
          previousP1Wins: baseP1,
          previousP2Wins: baseP2,
          lastWinnerId: player,
          updatedAt: nowMs,
        };

        t.update(roomDocRef, {
          p1Guesses,
          p2Guesses,
          status: 'round_over',
          winnerId: player,
          p1RevealedWord: p1Revealed,
          p2RevealedWord: p2Revealed,
          dailyScore,
          [`liveDraft.${player}`]: null,
          updatedAt: FieldValue.serverTimestamp(),
        });

        responseResult = {
          success: true,
          states,
          row,
          isWin: true,
          currentTurn: nextTurn,
          status: 'round_over',
          winnerId: player,
          p1RevealedWord: p1Revealed,
          p2RevealedWord: p2Revealed,
          dailyScore,
        };
      } else {
        // Continua o duelo, passando a vez
        t.update(roomDocRef, {
          p1Guesses,
          p2Guesses,
          currentTurn: nextTurn,
          [`liveDraft.${player}`]: null,
          updatedAt: FieldValue.serverTimestamp(),
        });

        responseResult = {
          success: true,
          states,
          row,
          isWin: false,
          currentTurn: nextTurn,
          status: 'dueling',
          winnerId: null,
        };
      }
    });

    if (transactionError) {
      const err = transactionError as { status: number; error: string; message: string };
      res.status(err.status).json({ error: err.error, message: err.message });
      return;
    }

    res.status(200).json(responseResult);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('Erro em word-duel-guess:', msg);
    res.status(500).json({ error: 'internal_error', detail: msg });
  }
}
