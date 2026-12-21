import crypto from 'crypto';

function generateToken() {
  // 32 bytes = 256 bits of security.
  // base64url makes it URL-safe without requiring URL encoding (no +, /, or =).
  return crypto.randomBytes(32).toString('base64url');
}

const siteId = process.argv[2] || process.env.VITE_SITE_ID || 'seu-site-id';
const p1Id = process.argv[3] || process.env.PARTNER1_ID || 'partner1';
const p2Id = process.argv[4] || process.env.PARTNER2_ID || 'partner2';

const partner1Token = generateToken();
const partner2Token = generateToken();

console.log('--- TOKENS MÁGICOS GERADOS ---');
console.log(`Site ID: ${siteId}`);
console.log(`\nTOKEN DE ${p1Id.toUpperCase()}:`);
console.log(partner1Token);
console.log(`\nTOKEN DE ${p2Id.toUpperCase()}:`);
console.log(partner2Token);
console.log('\n------------------------------');
console.log('COMO CADASTRAR NO FIREBASE CONSOLE:');
console.log('1. Acesse https://console.firebase.google.com/ e abra o seu projeto.');
console.log('2. Vá em Firestore Database.');
console.log(`3. Navegue até sites/${siteId}/player_tokens (ou crie a coleção).`);
console.log(`4. Adicione um documento para "${p1Id}":`);
console.log(`   - ID do documento: ${partner1Token}`);
console.log(`   - Campo: "player", Tipo: "string", Valor: "${p1Id}"`);
console.log(`5. Adicione um documento para "${p2Id}":`);
console.log(`   - ID do documento: ${partner2Token}`);
console.log(`   - Campo: "player", Tipo: "string", Valor: "${p2Id}"`);
console.log('\nDica: uso customizado -> node scripts/generateTokens.mjs <site-id> <partner1-id> <partner2-id>');
