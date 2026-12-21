import type { SiteConfig } from '../../config/siteConfig.schema';

/**
 * Returns the stable player IDs for a given SiteConfig.
 *
 * These IDs are used as Firestore document key suffixes (e.g. "snake_partner1").
 * They never change even if the display names change.
 *
 * New sites default to 'partner1'/'partner2'.
 */
export function getPlayerIds(config: SiteConfig | null) {
  const p1Id = config?.couple?.partner1?.playerId || config?.couple?.partner1?.name?.toLowerCase() || 'partner1';
  const p2Id = config?.couple?.partner2?.playerId || config?.couple?.partner2?.name?.toLowerCase() || 'partner2';
  return { p1Id, p2Id };
}

/**
 * Returns true if the given playerId belongs to one of the configured partners
 * (retaining legacy 'kevin'/'iara' compatibility only for the legacy site).
 */
export function isConfiguredPlayer(playerId: string | null | undefined, config: SiteConfig | null): boolean {
  if (!playerId) return false;
  const { p1Id, p2Id } = getPlayerIds(config);
  if (playerId === p1Id || playerId === p2Id) return true;
  if (config?.id === 'meu-site' && (playerId === 'kevin' || playerId === 'iara')) return true;
  return false;
}

/**
 * Given a player's stored ID, returns the display name.
 * Falls back to capitalizing the ID if no config match.
 */
export function getPlayerDisplayName(playerId: string, config: SiteConfig | null): string {
  if (!config) return capitalize(playerId);
  const { p1Id, p2Id } = getPlayerIds(config);
  if (playerId === p1Id) return config.couple.partner1.name;
  if (playerId === p2Id) return config.couple.partner2.name;
  return capitalize(playerId);
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
