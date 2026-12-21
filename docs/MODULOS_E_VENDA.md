# Guia de Módulos e Preparação para Venda (Automação)

Este documento define o contrato JSON de configuração de perfil (`SiteConfig` v3) para que sua futura automação possa ligar/desligar módulos passo a passo e provisionar novos sites de clientes sem editar código.

## Como funciona o sistema de módulos

O catálogo central fica em `src/config/modules.ts`. Quando um módulo está com valor `false`:

1. **Página Inicial (`Home.tsx`):** a seção não é renderizada.
2. **Menu Lateral (`HamburgerMenu.tsx`):** o item some automaticamente (e categorias vazias também).
3. **Rotas Diretas (`router.tsx` + `<ModuleGuard>`):** acessar a URL manualmente redireciona para `/`.
4. **Serviços Globais (`Shell.tsx`):** `AudioEngine`, `RetroShell`, `SyncPresenceBeacon` e toasts de convite dos jogos só são montados se o respectivo módulo estiver ativo.
5. **Painel Admin (`AdminShell.tsx`):** a aba de gerenciamento do módulo fica oculta para o cliente (mas pode ser reativada em **Configurações → Módulos Ativos**).

---

## Lista completa de chaves em `features`

| Categoria | Chave | Descrição |
| :--- | :--- | :--- |
| **Página Inicial** | `enableLetter` | Carta de Amor |
| | `enableCountdown` | Contador de tempo juntos |
| | `enableMusic` | Player de Músicas (MP3 / YouTube) |
| | `enableAlbum` | Álbum de Fotos |
| | `enableAcrostic` | Acróstico |
| | `enableLoveMessages` | Mensagens românticas aleatórias |
| | `enableTimeline` | Linha do Tempo ("Nossa História") |
| **Experiências** | `enableMilestones` | Universo de Marcos |
| | `enableStarMap` | Mapa das Estrelas |
| | `enableRetrospective` | Retrospectiva animada |
| | `enableDevotional` | Devocional do Casal |
| | `enableRoulette` | Roleta de Perguntas |
| **Jogos** | `enableGames` | Chave mestra de todos os jogos |
| | `enableQuiz` | Quiz do Casal *(pai: `enableGames`)* |
| | `enableWordGame` | Jogo de Palavras *(pai: `enableGames`)* |
| | `enableWordDuel` | Duelo de Palavras *(pai: `enableGames`)* |
| | `enableMemoryGame` | Jogo da Memória *(pai: `enableGames`)* |
| | `enableSnake` | Cobrinha *(pai: `enableGames`)* |
| | `enableSync` | Sincronia em Tempo Real *(pai: `enableGames`)* |
| | `enableUltimateTicTacToe` | Jogo da Velha Supreme *(pai: `enableGames`)* |
| **Plataforma** | `enableThemes` | Seletor de temas animados |
| | `enablePrivateAccess` | `true` = exige token mágico; `false` = site aberto por link |
| | `enableAiFeatures` | Recursos de IA (Gemini no Quiz e Devocional) |

---

## Exemplo de arquivo `perfil-cliente.json` para automação

```json
{
  "id": "ana-e-lucas",
  "couple": {
    "partner1": { "name": "Ana", "playerId": "partner1", "gender": "F", "birthDate": "1999-04-10" },
    "partner2": { "name": "Lucas", "playerId": "partner2", "gender": "M", "birthDate": "1997-08-22" }
  },
  "relationship": {
    "startDate": "2023-06-12"
  },
  "coverImageUrl": "https://res.cloudinary.com/.../capa.webp",
  "heroSubtitle": "Cada dia com você é meu favorito",
  "loveMessagesTitle": "Frases que me lembram você",
  "letter": {
    "direction": "p1-to-p2",
    "closing": "Com todo meu amor,",
    "paragraphs": [
      "Primeiro parágrafo da carta personalizada..."
    ]
  },
  "branding": {
    "menuTitle": "Ana & Lucas",
    "adminTitle": "Painel do Casal"
  },
  "features": {
    "enableTimeline": true,
    "enableGames": true,
    "enableMusic": true,
    "enableAlbum": true,
    "enableLetter": true,
    "enableCountdown": true,
    "enableAcrostic": false,
    "enableLoveMessages": true,
    "enableMilestones": false,
    "enableStarMap": true,
    "enableRetrospective": false,
    "enableDevotional": false,
    "enableRoulette": false,
    "enableQuiz": true,
    "enableWordGame": true,
    "enableWordDuel": false,
    "enableMemoryGame": true,
    "enableSnake": false,
    "enableSync": false,
    "enableUltimateTicTacToe": false,
    "enableThemes": true,
    "enablePrivateAccess": false,
    "enableAiFeatures": false
  }
}
```

## Como provisionar um novo cliente (Multi-tenant + E-mail separado)

1. Crie o documento e o usuário `site_admin` com **e-mail próprio do cliente** (o e-mail fica isolado na coleção privada `admin_users/{uid}` e nunca é exposto no doc público `sites/{siteId}`):
   ```bash
   node scripts/seed.mjs cliente@email.com SenhaForte123 --profile ./perfil-cliente.json --role site_admin
   ```
   Ou, se o site já existir no Firestore e você quiser apenas criar um e-mail dedicado para ele:
   ```bash
   node scripts/manage-admins.mjs create --email cliente@email.com --password SenhaForte123 --role site_admin --site ana-e-lucas --verified
   ```
2. Gerencie contas administrativas (ótimo para automação com `--json`):
   ```bash
   node scripts/manage-admins.mjs list
   node scripts/manage-admins.mjs sync-registry
   node scripts/manage-admins.mjs reset-link --email cliente@email.com
   node scripts/manage-admins.mjs disable --email cliente@email.com
   node scripts/manage-admins.mjs enable --email cliente@email.com
   ```
   > **Regra de ouro:** mantenha seu e-mail principal (`super_admin`) apenas como conta master da plataforma, e dê a cada site/cliente um e-mail próprio com `role: "site_admin"` + `siteId` exclusivo.
3. Para isolamento real de dados entre clientes, rode com `VITE_DATA_LAYOUT=site` (frontend) e `DATA_LAYOUT=site` (Vercel Functions), migrando antes os dados legados da raiz com:
   ```bash
   node scripts/migrate-to-site-layout.mjs --site meu-site --dry-run
   node scripts/migrate-to-site-layout.mjs --site meu-site --execute
   node scripts/migrate-to-site-layout.mjs --site meu-site --verify
   ```
4. Se `enablePrivateAccess` for `true`, gere os tokens mágicos (ou crie pelo painel `/admin/tokens`):
   ```bash
   node scripts/generateTokens.mjs ana-e-lucas partner1 partner2
   ```
5. Configure as variáveis de ambiente no deploy (`VITE_SITE_ID`, `VITE_DATA_LAYOUT=site`, `DATA_LAYOUT=site`, `VITE_SITE_NAME`, `VITE_FIREBASE_*`, `FIREBASE_PROJECT_ID`, `VITE_CLOUDINARY_*` e `GEMINI_API_KEY` caso `enableAiFeatures` seja `true`).
6. Publique as regras atualizadas de `firestore.rules` (incluindo a coleção privada `admin_users/{uid}`).
