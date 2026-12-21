/**
 * SCRIPT DE SETUP INICIAL — Romantic Engine (Pronto para Venda / Automação)
 *
 * Executa UMA VEZ para cada novo site/cliente:
 * 1. Criar o documento sites/<site-id> no Firestore (com perfil customizado ou padrão neutro)
 * 2. Criar (ou atualizar) o usuário Admin no Firebase Auth
 * 3. Definir Custom Claims (role: super_admin ou site_admin)
 *
 * Pré-requisitos:
 * - Node.js >= 22
 * - Arquivo serviceAccountKey.json na pasta scripts/
 *
 * Uso simples:
 *   node scripts/seed.mjs <admin-email> <admin-password>
 *
 * Uso com perfil JSON (recomendado para automação de onboarding):
 *   node scripts/seed.mjs <admin-email> <admin-password> --profile ./perfil-cliente.json --role site_admin
 */

import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join, resolve } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

function getArgValue(flag) {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && idx + 1 < process.argv.length) {
    return process.argv[idx + 1];
  }
  return undefined;
}

// ─── CONFIGURAÇÃO ───────────────────────────────────────────────────────────
const positionalArgs = process.argv.slice(2).filter((a, i, arr) => {
  if (a.startsWith('--')) return false;
  if (i > 0 && arr[i - 1].startsWith('--')) return false;
  return true;
});

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || positionalArgs[0];
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || positionalArgs[1];
const PROFILE_PATH = getArgValue('--profile') || process.env.SITE_PROFILE_PATH;
const ADMIN_ROLE = getArgValue('--role') || process.env.ADMIN_ROLE || 'super_admin';
const NO_OVERWRITE_SITE = process.argv.includes('--no-overwrite-site');

if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error('❌ ERRO: ADMIN_EMAIL e ADMIN_PASSWORD são obrigatórios.');
  console.error('   Uso: node scripts/seed.mjs <admin-email> <admin-password> [--profile perfil.json] [--role site_admin|super_admin]');
  process.exit(1);
}

let profileData = {};
if (PROFILE_PATH) {
  try {
    profileData = JSON.parse(readFileSync(resolve(PROFILE_PATH), 'utf8'));
    console.log(`📄 Perfil carregado de: ${PROFILE_PATH}`);
  } catch (err) {
    console.error(`❌ ERRO ao ler arquivo de perfil (${PROFILE_PATH}):`, err.message);
    process.exit(1);
  }
}

const SITE_ID = profileData.id || process.env.VITE_SITE_ID || 'novo-site';

let serviceAccount;
try {
  serviceAccount = JSON.parse(readFileSync(join(__dirname, 'serviceAccountKey.json'), 'utf8'));
} catch {
  console.error('❌ ERRO: Arquivo serviceAccountKey.json não encontrado em scripts/');
  console.error('   Baixe em: Firebase Console → Configurações do Projeto → Contas de Serviço → Gerar nova chave');
  process.exit(1);
}

initializeApp({ credential: cert(serviceAccount) });

const db = getFirestore();
const authAdmin = getAuth();

// ─── Dados iniciais do site (neutros + override do perfil) ──────────────────
const defaultFeatures = {
  enableTimeline: true,
  enableGames: true,
  enableMusic: true,
  enableAlbum: true,
  enableLetter: true,
  enableCountdown: true,
  enableAcrostic: true,
  enableLoveMessages: true,
  enableMilestones: true,
  enableStarMap: true,
  enableRetrospective: true,
  enableDevotional: true,
  enableRoulette: true,
  enableQuiz: true,
  enableWordGame: true,
  enableWordDuel: true,
  enableMemoryGame: true,
  enableSnake: true,
  enableSync: true,
  enableUltimateTicTacToe: true,
  enableThemes: true,
  enablePrivateAccess: true,
  enableAiFeatures: true,
};

const initialSiteConfig = {
  id: SITE_ID,
  couple: {
    partner1: {
      name: profileData.couple?.partner1?.name || 'Parceiro 1',
      playerId: profileData.couple?.partner1?.playerId || 'partner1',
      birthDate: profileData.couple?.partner1?.birthDate || '',
      gender: profileData.couple?.partner1?.gender || 'M',
      avatar: profileData.couple?.partner1?.avatar || '/avatars/avatar_1.webp',
    },
    partner2: {
      name: profileData.couple?.partner2?.name || 'Parceiro 2',
      playerId: profileData.couple?.partner2?.playerId || 'partner2',
      birthDate: profileData.couple?.partner2?.birthDate || '',
      gender: profileData.couple?.partner2?.gender || 'F',
      avatar: profileData.couple?.partner2?.avatar || '/avatars/avatar_2.webp',
    },
  },
  relationship: {
    startDate: profileData.relationship?.startDate || new Date().toISOString().slice(0, 10),
  },
  theme: {
    colors: {
      bg: '#07050f',
      primary: '#9d4edd',
      secondary: '#e0aaff',
      accent: '#c77dff',
      text: '#ffffff',
      textSecondary: '#a1a1aa',
      cardBg: 'rgba(15, 10, 30, 0.4)',
      cardBorder: 'rgba(157, 78, 221, 0.4)',
      ...(profileData.theme?.colors || {}),
    },
  },
  features: {
    ...defaultFeatures,
    ...(profileData.features || {}),
  },
  ...(profileData.coverImageUrl ? { coverImageUrl: profileData.coverImageUrl } : {}),
  ...(profileData.heroSubtitle ? { heroSubtitle: profileData.heroSubtitle } : {}),
  ...(profileData.loveMessages ? { loveMessages: profileData.loveMessages } : {}),
  ...(profileData.loveMessagesTitle ? { loveMessagesTitle: profileData.loveMessagesTitle } : {}),
  ...(profileData.letter ? { letter: profileData.letter } : {}),
  ...(profileData.acrostic ? { acrostic: profileData.acrostic } : {}),
  ...(profileData.branding ? { branding: profileData.branding } : {}),
  _meta: {
    createdAt: new Date().toISOString(),
    version: '3.0',
  },
};

async function run() {
  console.log(`\n🚀 Iniciando setup do site "${SITE_ID}"...`);

  if (!NO_OVERWRITE_SITE) {
    await db.collection('sites').doc(SITE_ID).set(initialSiteConfig, { merge: true });
    console.log(`✅ Documento sites/${SITE_ID} salvo no Firestore.`);
  } else {
    console.log(`ℹ️  --no-overwrite-site ativo: mantendo documento sites/${SITE_ID} intacto.`);
  }

  let userRecord;
  let isNewUser = false;
  try {
    userRecord = await authAdmin.getUserByEmail(ADMIN_EMAIL);
    console.log(`ℹ️  Usuário já existe (${userRecord.uid}), atualizando senha e claims...`);
    await authAdmin.updateUser(userRecord.uid, { password: ADMIN_PASSWORD });
  } catch (err) {
    if (err.code === 'auth/user-not-found') {
      isNewUser = true;
      userRecord = await authAdmin.createUser({
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        emailVerified: true,
      });
      console.log(`✅ Usuário admin criado (${userRecord.uid}).`);
    } else {
      throw err;
    }
  }

  const claims =
    ADMIN_ROLE === 'site_admin'
      ? { role: 'site_admin', siteId: SITE_ID }
      : { role: 'super_admin' };

  await authAdmin.setCustomUserClaims(userRecord.uid, claims);
  console.log(`✅ Claims atribuídas:`, claims);

  // Registro privado do administrador (nunca no documento público sites/{siteId})
  await db.collection('admin_users').doc(userRecord.uid).set(
    {
      uid: userRecord.uid,
      email: ADMIN_EMAIL.trim().toLowerCase(),
      role: claims.role,
      siteId: claims.siteId || null,
      emailVerified: Boolean(userRecord.emailVerified || isNewUser),
      disabled: false,
      updatedAt: new Date().toISOString(),
      ...(isNewUser ? { createdAt: new Date().toISOString() } : {}),
    },
    { merge: true }
  );
  console.log(`✅ Registro privado salvo em admin_users/${userRecord.uid}.`);
  console.log(`\n🎉 Setup concluído! Acesse /admin/login com ${ADMIN_EMAIL}.\n`);
}

run().catch((err) => {
  console.error('❌ Falha no setup:', err);
  process.exit(1);
});
