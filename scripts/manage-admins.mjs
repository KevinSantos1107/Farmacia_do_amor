/**
 * GESTÃO DE ADMINISTRADORES E SEPARAÇÃO DE E-MAILS — Romantic Engine
 *
 * Permite criar, listar, vincular, desativar e gerar links de senha
 * para contas individuais (site_admin por siteId), mantendo o super_admin
 * separado dos e-mails de clientes.
 *
 * Os metadados privados (email, role, siteId) ficam exclusivamente em
 * `admin_users/{uid}` no Firestore (nunca no doc público `sites/{siteId}`).
 *
 * Pré-requisito: scripts/serviceAccountKey.json
 *
 * Comandos:
 *   node scripts/manage-admins.mjs list [--json]
 *   node scripts/manage-admins.mjs create --email <email> --password <senha> --site <siteId> [--role site_admin|super_admin] [--name "Nome"] [--verified] [--json]
 *   node scripts/manage-admins.mjs assign --email <email> --role site_admin|super_admin [--site <siteId>] [--force] [--json]
 *   node scripts/manage-admins.mjs verify --email <email>
 *   node scripts/manage-admins.mjs disable --email <email>
 *   node scripts/manage-admins.mjs enable --email <email>
 *   node scripts/manage-admins.mjs reset-link --email <email> [--json]
 *   node scripts/manage-admins.mjs sync-registry
 */

import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SAFE_SITE_ID_RE = /^[a-zA-Z0-9_-]{2,100}$/;

const args = process.argv.slice(2);
const command = args[0];

function getArg(flag) {
  const idx = args.indexOf(flag);
  if (idx !== -1 && idx + 1 < args.length && !args[idx + 1].startsWith('--')) {
    return args[idx + 1];
  }
  return undefined;
}
const hasFlag = (flag) => args.includes(flag);
const asJson = hasFlag('--json');

let serviceAccount;
try {
  serviceAccount = JSON.parse(readFileSync(join(__dirname, 'serviceAccountKey.json'), 'utf8'));
} catch {
  console.error('❌ ERRO: scripts/serviceAccountKey.json não encontrado.');
  process.exit(1);
}

initializeApp({ credential: cert(serviceAccount) });
const auth = getAuth();
const db = getFirestore();

function fail(message) {
  if (asJson) {
    console.log(JSON.stringify({ ok: false, error: message }));
  } else {
    console.error(`❌ ${message}`);
  }
  process.exit(1);
}

function output(data, humanFn) {
  if (asJson) {
    console.log(JSON.stringify({ ok: true, ...data }, null, 2));
  } else {
    humanFn(data);
  }
}

async function listAllAdminAuthUsers() {
  const admins = [];
  let nextPageToken;
  do {
    const res = await auth.listUsers(1000, nextPageToken);
    for (const u of res.users) {
      if (u.email || (u.providerData && u.providerData.length > 0)) {
        admins.push(u);
      }
    }
    nextPageToken = res.pageToken;
  } while (nextPageToken);
  return admins;
}

async function upsertRegistry(user, claims, extra = {}) {
  const docData = {
    uid: user.uid,
    email: user.email || null,
    displayName: user.displayName || extra.displayName || null,
    role: claims.role || null,
    siteId: claims.siteId || null,
    emailVerified: Boolean(user.emailVerified),
    disabled: Boolean(user.disabled),
    updatedAt: new Date().toISOString(),
    ...extra,
  };
  await db.collection('admin_users').doc(user.uid).set(docData, { merge: true });
  return docData;
}

async function main() {
  if (!command || command === '--help' || command === '-h') {
    console.log(`
Uso:
  node scripts/manage-admins.mjs list [--json]
  node scripts/manage-admins.mjs create --email <e> --password <p> --site <siteId> [--role site_admin|super_admin] [--name "Nome"] [--verified] [--json]
  node scripts/manage-admins.mjs assign --email <e> --role site_admin|super_admin [--site <siteId>] [--force] [--json]
  node scripts/manage-admins.mjs verify --email <e>
  node scripts/manage-admins.mjs disable --email <e>
  node scripts/manage-admins.mjs enable --email <e>
  node scripts/manage-admins.mjs reset-link --email <e> [--json]
  node scripts/manage-admins.mjs sync-registry
`);
    return;
  }

  if (command === 'list') {
    const users = await listAllAdminAuthUsers();
    const regSnap = await db.collection('admin_users').get();
    const regIds = new Set(regSnap.docs.map((d) => d.id));

    const rows = users.map((u) => ({
      uid: u.uid,
      email: u.email,
      displayName: u.displayName || null,
      role: u.customClaims?.role || null,
      siteId: u.customClaims?.siteId || null,
      emailVerified: Boolean(u.emailVerified),
      disabled: Boolean(u.disabled),
      inRegistry: regIds.has(u.uid),
    }));

    output({ projectId: serviceAccount.project_id, admins: rows }, ({ projectId, admins }) => {
      console.log(`\nProjeto: ${projectId} | Admins encontrados: ${admins.length}\n`);
      console.table(admins);
    });
    return;
  }

  if (command === 'sync-registry') {
    const users = await listAllAdminAuthUsers();
    const synced = [];
    for (const u of users) {
      const claims = u.customClaims || {};
      const entry = await upsertRegistry(u, claims);
      synced.push({ uid: entry.uid, email: entry.email, role: entry.role, siteId: entry.siteId });
    }
    output({ syncedCount: synced.length, synced }, ({ syncedCount }) => {
      console.log(`✅ Registro privado admin_users sincronizado com ${syncedCount} conta(s).`);
    });
    return;
  }

  if (command === 'create') {
    const email = getArg('--email')?.trim().toLowerCase();
    const password = getArg('--password');
    const role = getArg('--role') || 'site_admin';
    const siteId = getArg('--site')?.trim();
    const displayName = getArg('--name')?.trim();
    const verified = hasFlag('--verified');

    if (!email || !email.includes('@')) fail('Informe um --email válido.');
    if (!password || password.length < 6) fail('Informe uma --password com pelo menos 6 caracteres.');
    if (role !== 'site_admin' && role !== 'super_admin') fail('--role deve ser site_admin ou super_admin.');
    if (role === 'site_admin' && (!siteId || !SAFE_SITE_ID_RE.test(siteId))) {
      fail('Para site_admin, informe um --site válido (letras, números, _ ou -).');
    }

    let existing = null;
    try {
      existing = await auth.getUserByEmail(email);
    } catch (err) {
      if (err.code !== 'auth/user-not-found') throw err;
    }
    if (existing) {
      fail(`O e-mail ${email} já existe no Firebase Auth (uid: ${existing.uid}). Use "assign" para atualizar claims.`);
    }

    const user = await auth.createUser({
      email,
      password,
      emailVerified: verified,
      ...(displayName ? { displayName } : {}),
    });

    const claims = role === 'site_admin' ? { role: 'site_admin', siteId } : { role: 'super_admin' };
    await auth.setCustomUserClaims(user.uid, claims);
    const registry = await upsertRegistry(user, claims, {
      createdAt: new Date().toISOString(),
      ...(displayName ? { displayName } : {}),
    });

    output({ user: registry }, ({ user: u }) => {
      console.log(`✅ Administrador criado com sucesso!`);
      console.log(`   UID:    ${u.uid}`);
      console.log(`   E-mail: ${u.email}`);
      console.log(`   Role:   ${u.role}`);
      console.log(`   SiteId: ${u.siteId || '(global)'}`);
    });
    return;
  }

  if (command === 'assign') {
    const email = getArg('--email')?.trim().toLowerCase();
    const role = getArg('--role');
    const siteId = getArg('--site')?.trim();
    const force = hasFlag('--force');

    if (!email) fail('Informe --email.');
    if (role !== 'site_admin' && role !== 'super_admin') fail('--role deve ser site_admin ou super_admin.');
    if (role === 'site_admin' && (!siteId || !SAFE_SITE_ID_RE.test(siteId))) {
      fail('Para site_admin, informe um --site válido.');
    }

    const user = await auth.getUserByEmail(email);
    const currentRole = user.customClaims?.role;

    if (currentRole === 'super_admin' && role !== 'super_admin' && !force) {
      const all = await listAllAdminAuthUsers();
      const activeSupers = all.filter((u) => !u.disabled && u.customClaims?.role === 'super_admin');
      if (activeSupers.length <= 1) {
        fail('Operação bloqueada: esta é a única conta super_admin ativa. Use --force apenas se tiver certeza.');
      }
    }

    const claims = role === 'site_admin' ? { role: 'site_admin', siteId } : { role: 'super_admin' };
    await auth.setCustomUserClaims(user.uid, claims);
    const registry = await upsertRegistry(user, claims);

    output({ user: registry }, ({ user: u }) => {
      console.log(`✅ Permissões atualizadas para ${u.email}: ${u.role}${u.siteId ? ` (${u.siteId})` : ''}`);
      console.log('ℹ️  O usuário precisa fazer logout/login (ou aguardar renovação do token) para aplicar as novas claims.');
    });
    return;
  }

  if (command === 'verify') {
    const email = getArg('--email')?.trim().toLowerCase();
    if (!email) fail('Informe --email.');
    const user = await auth.getUserByEmail(email);
    const updated = await auth.updateUser(user.uid, { emailVerified: true });
    await upsertRegistry(updated, updated.customClaims || {});
    output({ uid: updated.uid, email: updated.email, emailVerified: true }, () => {
      console.log(`✅ E-mail marcado como verificado: ${updated.email}`);
    });
    return;
  }

  if (command === 'disable' || command === 'enable') {
    const email = getArg('--email')?.trim().toLowerCase();
    if (!email) fail('Informe --email.');
    const disabled = command === 'disable';
    const user = await auth.getUserByEmail(email);

    if (disabled && user.customClaims?.role === 'super_admin' && !hasFlag('--force')) {
      const all = await listAllAdminAuthUsers();
      const activeSupers = all.filter((u) => !u.disabled && u.customClaims?.role === 'super_admin');
      if (activeSupers.length <= 1) {
        fail('Operação bloqueada: não é permitido desativar a única conta super_admin ativa.');
      }
    }

    const updated = await auth.updateUser(user.uid, { disabled });
    if (disabled) {
      await auth.revokeRefreshTokens(user.uid);
    }
    await upsertRegistry(updated, updated.customClaims || {});
    output({ uid: updated.uid, email: updated.email, disabled }, () => {
      console.log(`✅ Conta ${disabled ? 'desativada (sessões revogadas)' : 'reativada'}: ${updated.email}`);
    });
    return;
  }

  if (command === 'reset-link') {
    const email = getArg('--email')?.trim().toLowerCase();
    if (!email) fail('Informe --email.');
    const link = await auth.generatePasswordResetLink(email);
    output({ email, resetLink: link }, () => {
      console.log(`\n🔑 Link de definição/redefinição de senha para ${email}:\n${link}\n`);
    });
    return;
  }

  fail(`Comando desconhecido: ${command}. Rode com --help para ver as opções.`);
}

main().catch((err) => {
  fail(err?.message || String(err));
});
